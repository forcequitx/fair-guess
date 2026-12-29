import * as v from "valibot";

import { aliveMessage, type ChangesAnswer, liveMessage } from "@/lib/api";
import { pollChanges } from "@/lib/change-polling";
import { knownMarkets, learnNext, NOTHING_KNOWN } from "@/lib/known-markets";
import { announceChange } from "@/lib/stellar/changes";
import { currentAddress } from "@/lib/stellar/wallet";
import { createStore } from "@/lib/store";

const FIRST_DELAY_MS = 1_000;
const LONGEST_DELAY_MS = 30_000;
/** The server says something at least every 20 seconds. */
const SILENT_AFTER_MS = 45_000;
/** After so long without a message on a new connection, the page asks for the changes itself. */
const POLL_AFTER_MS = 10_000;

/** A copy that follows the network is a few seconds old. */
const MOST_SECONDS_BEHIND = 60;

/** Why the numbers on the page may be old. `interrupted`: neither the live connection nor asking works.
    `behind`: both work, but the server itself cannot read the network. */
type LiveState = "current" | "interrupted" | "behind";
export const liveState = createStore<LiveState>("current");

const learnAge = (secondsBehind: number) =>
  liveState.write(secondsBehind > MOST_SECONDS_BEHIND ? "behind" : "current");

/** Receives every change of the markets while the page is visible. While the live connection does not work,
    the page asks for the changes instead and goes on trying to connect. `onReset` is called when too much
    was missed and the page has to be read again. Returns a function that ends all of it. */
export function openLiveConnection(onReset: () => void): () => void {
  let source: EventSource | null = null;
  let failures = 0;
  let silence: ReturnType<typeof setTimeout> | undefined;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let backup: ReturnType<typeof setTimeout> | null = null;
  let stopPolling: (() => void) | null = null;

  function connect(): void {
    const { until } = knownMarkets.read();
    if (until === null || document.hidden || source || retry) return;
    source = new EventSource(`/api/stream?since=${until}`);
    source.addEventListener("message", receive);
    source.addEventListener("alive", receiveAge);
    source.addEventListener("reset", reset);
    source.addEventListener("error", tryAgain);
    waitForMore();
    /** The first message comes at once. A proxy that holds the messages back lets nothing through, and
        reports no error. */
    prepareBackup();
  }

  function waitForMore(): void {
    clearTimeout(silence);
    silence = setTimeout(tryAgain, SILENT_AFTER_MS);
  }

  function receive(event: MessageEvent<string>): void {
    waitForMore();
    const message = v.safeParse(liveMessage, event.data);
    if (!message.success) return;
    const isAfterFailure = failures > 0;
    failures = 0;
    endBackup();
    if (liveState.read() === "interrupted") liveState.write("current");
    learnNext({ ...message.output, change: Number(event.lastEventId) });
    const address = currentAddress();
    /** The first message after a gap does not say whose positions changed in between. */
    if (address && (isAfterFailure || message.output.traders.includes(address))) announceChange();
  }

  function receiveAge(event: MessageEvent<string>): void {
    waitForMore();
    const message = v.safeParse(aliveMessage, event.data);
    if (message.success) learnAge(message.output.secondsBehind);
  }

  function receiveAnswer({ isReset, secondsBehind, ...news }: ChangesAnswer): void {
    learnAge(secondsBehind);
    if (isReset) {
      reset();
      return;
    }
    learnNext(news);
    /** An answer does not say whose positions changed. */
    if (currentAddress() && news.markets.length > 0) announceChange();
  }

  function reset(): void {
    close();
    endBackup();
    knownMarkets.write(NOTHING_KNOWN);
    onReset();
    if (currentAddress()) announceChange();
  }

  /** The browser would try again by itself, but always at the same pace and never after a refusal. */
  function tryAgain(): void {
    close();
    failures += 1;
    prepareBackup();
    const longest = Math.min(LONGEST_DELAY_MS, FIRST_DELAY_MS * 2 ** (failures - 1));
    retry = setTimeout(
      () => {
        retry = null;
        connect();
      },
      longest / 2 + (Math.random() * longest) / 2,
    );
  }

  function prepareBackup(): void {
    if (stopPolling) return;
    backup ??= setTimeout(() => {
      backup = null;
      stopPolling = pollChanges({
        onAnswer: receiveAnswer,
        onFailure: () => liveState.write("interrupted"),
      });
    }, POLL_AFTER_MS);
  }

  function endBackup(): void {
    if (backup) clearTimeout(backup);
    backup = null;
    stopPolling?.();
    stopPolling = null;
  }

  function close(): void {
    clearTimeout(silence);
    if (retry) clearTimeout(retry);
    retry = null;
    source?.close();
    source = null;
  }

  function onVisible(): void {
    if (!document.hidden) {
      connect();
      return;
    }
    /** A page in the background closes the connection itself, so nothing is lost. */
    close();
    endBackup();
  }

  /** The first page may still be on its way, and only its answer says where to start. */
  const stopListening = knownMarkets.subscribe(connect);
  document.addEventListener("visibilitychange", onVisible);
  connect();
  return () => {
    stopListening();
    document.removeEventListener("visibilitychange", onVisible);
    liveState.write("current");
    close();
    endBackup();
  };
}
