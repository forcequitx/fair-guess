import type { IncomingMessage, ServerResponse } from "node:http";

import { PUBLIC_HEADERS } from "@fair-guess/service-kit/reply";
import { visitorOf } from "@fair-guess/service-kit/request-limit";

import { changesSince } from "./changes.ts";
import { onUpdate, type Update } from "./live.ts";
import { latestRates } from "./records.ts";

/** Pushes every change to the visitors with an open connection, as server-sent events. */

const MOST_CONNECTIONS = 5_000;
/** Many people can share one network, such as an office or a phone company. */
const MOST_FROM_ONE_NETWORK = 50;
/** Proxies end a connection that stays silent for about a minute, and the site takes it for dead. */
const HEARTBEAT_MS = 20_000;
/** A visitor who takes nothing in for so long is cut off, and comes back when they can. */
const MOST_UNSENT_BYTES = 1_000_000;

const connections = new Map<ServerResponse, string | null>();

export function hasRoomFor(request: IncomingMessage): boolean {
  if (connections.size >= MOST_CONNECTIONS) return false;
  const visitor = visitorOf(request);
  if (visitor === null) return true;
  return [...connections.values()].filter((other) => other === visitor).length < MOST_FROM_ONE_NETWORK;
}

/** `since` is the last change that the visitor knows. The first message has everything after it. */
export function openStream(request: IncomingMessage, response: ServerResponse, since: number): void {
  response.writeHead(200, {
    ...PUBLIC_HEADERS,
    "Content-Type": "text/event-stream; charset=utf-8",
    /** Without `no-transform`, a proxy may collect the messages to compress them together. */
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
  });
  connections.set(response, visitorOf(request));
  response.once("close", () => connections.delete(response));

  const missed = changesSince(since);
  response.write(missed ? message(missed.change, missed.markets, [], missed.rates) : RESET);
}

export function closeStreams(): void {
  clearInterval(heartbeat);
  for (const response of connections.keys()) response.end();
}

const RESET = "event: reset\ndata: {}\n\n";

function message(change: number, markets: readonly string[], traders: readonly string[], rates: string) {
  const data = `{"markets":[${markets.join(",")}],"traders":${JSON.stringify(traders)},"rates":${rates}}`;
  return `id: ${change}\ndata: ${data}\n\n`;
}

/** All connections share the same bytes, so the text is encoded and kept in memory only once. */
function sendToAll(text: string): void {
  const bytes = Buffer.from(text);
  for (const response of connections.keys()) {
    if (response.writableLength > MOST_UNSENT_BYTES) response.destroy();
    else response.write(bytes);
  }
}

onUpdate(({ change, markets, traders, hasNewRates }: Update) => {
  if (connections.size === 0) return;
  sendToAll(message(change, markets, traders, hasNewRates ? latestRates() : "[]"));
});

const heartbeat = setInterval(() => sendToAll("event: alive\ndata: {}\n\n"), HEARTBEAT_MS);
