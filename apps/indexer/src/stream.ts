import type { IncomingMessage, ServerResponse } from "node:http";

import { PUBLIC_HEADERS } from "@fair-guess/service-kit/reply";
import { type Networks, networksOf, WIDE_FACTOR } from "@fair-guess/service-kit/request-limit";

import { changesSince } from "./changes.ts";
import { onUpdate, type Update } from "./live.ts";
import { secondsBehind } from "./progress.ts";
import { latestRates } from "./records.ts";

/** Pushes every change to the visitors with an open connection, as server-sent events. */

const MOST_CONNECTIONS = 5_000;
/** Many people can share one network, such as an office, an event, or a phone company behind one address. */
const MOST_FROM_ONE_NETWORK = 200;
/** Proxies end a connection that stays silent for about a minute, and the site takes it for dead. */
const HEARTBEAT_MS = 20_000;
/** A visitor with more than this unsent is cut off, and comes back when they can. The largest first message
    has about 243,000 bytes, and each connection keeps its own copy of it until it is sent. */
const MOST_UNSENT_BYTES = 256_000;

const connections = new Map<ServerResponse, Networks | null>();
/** How many connections each network has open. */
const narrowCounts = new Map<string, number>();
const wideCounts = new Map<string, number>();

export function hasRoomFor(request: IncomingMessage): boolean {
  if (connections.size >= MOST_CONNECTIONS) return false;
  const networks = networksOf(request);
  if (networks === null) return true;
  if ((narrowCounts.get(networks.narrow) ?? 0) >= MOST_FROM_ONE_NETWORK) return false;
  return networks.wide === null || (wideCounts.get(networks.wide) ?? 0) < MOST_FROM_ONE_NETWORK * WIDE_FACTOR;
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
  const networks = networksOf(request);
  connections.set(response, networks);
  countStream(networks, 1);
  response.once("close", () => {
    connections.delete(response);
    countStream(networks, -1);
  });

  const missed = changesSince(since);
  response.write(missed ? message(missed.change, missed.markets, [], missed.rates) : RESET);
  response.write(alive());
}

function countStream(networks: Networks | null, by: 1 | -1): void {
  if (networks === null) return;
  addTo(narrowCounts, networks.narrow, by);
  if (networks.wide !== null) addTo(wideCounts, networks.wide, by);
}

function addTo(counts: Map<string, number>, key: string, by: number): void {
  const left = (counts.get(key) ?? 0) + by;
  if (left > 0) counts.set(key, left);
  else counts.delete(key);
}

export function closeStreams(): void {
  clearInterval(heartbeat);
  for (const response of connections.keys()) response.end();
}

const RESET = "event: reset\ndata: {}\n\n";
const alive = () => `event: alive\ndata: {"secondsBehind":${secondsBehind()}}\n\n`;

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

const heartbeat = setInterval(() => sendToAll(alive()), HEARTBEAT_MS);
