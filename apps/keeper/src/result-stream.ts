import * as v from "valibot";

import { setAlarm } from "@fair-guess/service-kit/alarm";
import { retryDelay, sleep } from "@fair-guess/service-kit/sleep";

import { warn } from "./report.ts";

/** Polymarket's public market channel. It needs no account. */
const PING_MS = 10_000;
/** Polymarket answers every ping, so a longer silence means that the connection is lost. */
const SILENT_AFTER_MS = 30_000;
/** A connection that ends sooner counts as a failure, so that the next one waits longer. */
const STEADY_AFTER_MS = 60_000;
const LONGEST_IDLE_MS = 60 * 60_000;
const FAILURES_BEFORE_WARNING = 5;

/** Polymarket has two tokens for each range, one for "Yes" and one for "No". */
const resolvedSchema = v.object({
  event_type: v.literal("market_resolved"),
  assets_ids: v.array(v.string()),
});

export type ResultStream = {
  /** Replaces the tokens whose results are awaited. Without any, there is no connection. */
  watch: (tokens: ReadonlySet<string>) => void;
  isOpen: () => boolean;
};

type Listener = {
  onResolved: (tokens: readonly string[]) => void;
  /** Results may have been missed before the connection opened. */
  onOpen: () => void;
  onClose: () => void;
};

export function openResultStream(url: string, listener: Listener, stop: AbortSignal): ResultStream {
  const hasTokens = setAlarm(stop);
  let watched: ReadonlySet<string> = new Set();
  let socket: WebSocket | null = null;

  const isOpen = () => socket?.readyState === WebSocket.OPEN;

  function watch(tokens: ReadonlySet<string>): void {
    const added = [...tokens].filter((token) => !watched.has(token));
    const removed = [...watched].filter((token) => !tokens.has(token));
    watched = tokens;
    if (tokens.size === 0) socket?.close();
    else if (socket?.readyState !== WebSocket.OPEN) hasTokens.ring();
    else {
      if (added.length > 0) send(socket, { ...subscription(added), operation: "subscribe" });
      if (removed.length > 0) send(socket, { ...subscription(removed), operation: "unsubscribe" });
    }
  }

  /** Ends when the connection does, and tells whether it was a good one: it lasted, or was closed here
      because no result is awaited any more. */
  async function connect(): Promise<boolean> {
    const startedAt = Date.now();
    const connection = new WebSocket(url);
    socket = connection;
    let hasOpened = false;
    let silence: ReturnType<typeof setTimeout> | undefined;
    const over = new AbortController();
    const { signal } = over;

    await new Promise<void>((resolve) => {
      /** After a silence, the other side does not confirm the end either, so nobody may wait for it. */
      const giveUp = () => {
        connection.close();
        resolve();
      };
      const listenOn = () => {
        clearTimeout(silence);
        silence = setTimeout(giveUp, SILENT_AFTER_MS);
      };
      listenOn();
      stop.addEventListener("abort", giveUp, { signal });
      connection.addEventListener(
        "open",
        () => {
          hasOpened = true;
          send(connection, { ...subscription([...watched]), type: "market" });
          listener.onOpen();
        },
        { signal },
      );
      connection.addEventListener(
        "message",
        ({ data }) => {
          listenOn();
          const tokens = resolvedTokens(data);
          if (tokens.length > 0) listener.onResolved(tokens);
        },
        { signal },
      );
      connection.addEventListener("close", () => resolve(), { signal });
      connection.addEventListener("error", () => resolve(), { signal });
      const ping = setInterval(() => {
        if (hasOpened) connection.send("PING");
      }, PING_MS);
      signal.addEventListener("abort", () => clearInterval(ping));
    });

    over.abort();
    clearTimeout(silence);
    socket = null;
    listener.onClose();
    return hasOpened && (watched.size === 0 || Date.now() - startedAt >= STEADY_AFTER_MS);
  }

  async function run(): Promise<void> {
    let failures = 0;
    while (!stop.aborted) {
      if (watched.size === 0) {
        await hasTokens.wait(LONGEST_IDLE_MS);
        continue;
      }
      failures = (await connect()) ? 1 : failures + 1;
      if (failures >= FAILURES_BEFORE_WARNING) {
        void warn("Polymarket's live connection keeps failing, so its questions are read every minute");
      }
      await sleep(retryDelay(failures), stop);
    }
  }

  void run();
  return { watch, isOpen };
}

function subscription(tokens: readonly string[]) {
  /** Polymarket sends results only to connections that ask for its custom features. */
  return { assets_ids: tokens, custom_feature_enabled: true };
}

function send(socket: WebSocket, message: object): void {
  socket.send(JSON.stringify(message));
}

/** The channel also carries every order of the watched tokens, which is skipped without being parsed. */
function resolvedTokens(data: unknown): string[] {
  if (typeof data !== "string" || !data.includes("market_resolved")) return [];
  const parsed = v.safeParse(v.pipe(v.string(), v.parseJson()), data);
  if (!parsed.success) return [];
  const messages: unknown[] = Array.isArray(parsed.output) ? parsed.output : [parsed.output];
  return messages.flatMap((message) => (v.is(resolvedSchema, message) ? message.assets_ids : []));
}
