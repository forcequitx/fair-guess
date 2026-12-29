import type { EventSource, Market } from "@fair-guess/kit/market";
import { setAlarm } from "@fair-guess/service-kit/alarm";
import { errorText } from "@fair-guess/service-kit/error-text";
import { retryDelay } from "@fair-guess/service-kit/sleep";

import { type Outcome, readResult } from "./polymarket.ts";
import { log, warn } from "./report.ts";
import { openResultStream } from "./result-stream.ts";

const STREAM_URL = "wss://ws-subscriptions-clob.polymarket.com/ws/market";

/** The page of a question follows its live result after a moment, and its ranges end one by one. */
const CHECKS_AFTER_MESSAGE_MS = [1_000, 5_000, 15_000, 60_000, 5 * 60_000];
/** Finds a result that the live connection did not bring, although it seems to work. */
const CHECK_BESIDE_STREAM_MS = 5 * 60_000;
/** For the time without a live connection, and for a question whose ranges have all ended, because the
    connection says nothing more about it. */
const CHECK_ALONE_MS = 60_000;
const LONGEST_PAUSE_MS = 60 * 60_000;
const FAILURES_BEFORE_WARNING = 5;

/** `missing` means that Polymarket answered, but no longer has the question. `since` is when an unclear
    result was first seen, in Unix seconds. */
type EventResult =
  Exclude<Outcome, { kind: "unclear" }> | { kind: "unclear"; since: number } | { kind: "missing" };

type Followed = {
  id: number;
  source: EventSource;
  tokens: readonly string[];
  result: EventResult | null;
  checkAt: number;
  nextChecks: number[];
  /** Failed requests in a row. */
  failures: number;
};

export type EventResults = {
  /** Replaces the closed markets whose results are awaited. */
  follow: (markets: readonly Market[]) => void;
  /** `null` until the question was read once. */
  resultOf: (marketId: number) => EventResult | null;
};

function nextResultOf(last: EventResult | null, answer: Outcome | { kind: "missing" }): EventResult {
  if (answer.kind !== "unclear") return answer;
  return last?.kind === "unclear" ? last : { ...answer, since: Math.floor(Date.now() / 1000) };
}

/** Learns the results of questions from Polymarket's live connection, and by reading them at fixed times in
    case a message is lost. A message only starts a check: what counts is the page of the question, which
    names the winner among all ranges. */
export function followResults(onResult: () => void, stop: AbortSignal): EventResults {
  const alarm = setAlarm(stop);
  const followed = new Map<number, Followed>();
  const stream = openResultStream(
    STREAM_URL,
    { onResolved, onOpen: () => checkAllBy(0), onClose: () => checkAllBy(Date.now() + CHECK_ALONE_MS) },
    stop,
  );

  function onResolved(tokens: readonly string[]): void {
    const ended = [...followed.values()].filter((each) =>
      each.tokens.some((token) => tokens.includes(token)),
    );
    for (const each of ended) {
      const [first = 0, ...rest] = CHECKS_AFTER_MESSAGE_MS;
      each.checkAt = Date.now() + first;
      each.nextChecks = rest;
    }
    if (ended.length > 0) alarm.ring();
  }

  function checkAllBy(time: number): void {
    for (const each of followed.values()) each.checkAt = Math.min(each.checkAt, time);
    alarm.ring();
  }

  function follow(markets: readonly Market[]): void {
    const ids = new Set(markets.map(({ id }) => id));
    let hasChanged = false;
    for (const id of followed.keys()) {
      if (!ids.has(id)) hasChanged = followed.delete(id);
    }
    for (const { id, source } of markets) {
      if (source.kind !== "event" || followed.has(id)) continue;
      const nothing = { tokens: [], result: null, checkAt: 0, nextChecks: [], failures: 0 };
      followed.set(id, { id, source, ...nothing });
      hasChanged = true;
    }
    if (hasChanged) alarm.ring();
  }

  async function check(each: Followed): Promise<void> {
    let answer;
    try {
      answer = await readResult(each.source.page, each.source.labels);
    } catch (error) {
      /** A failed request says nothing about the question, so the last result stays. */
      each.failures += 1;
      each.checkAt = Date.now() + retryDelay(each.failures);
      log(`the question of market ${each.id} could not be read: ${errorText(error)}`);
      if (each.failures >= FAILURES_BEFORE_WARNING) {
        void warn("results on Polymarket cannot be read, and the keeper goes on trying");
      }
      return;
    }
    each.failures = 0;
    each.tokens = answer?.tokens ?? [];
    each.result = nextResultOf(each.result, answer?.outcome ?? { kind: "missing" });
    const isWatched = each.tokens.length > 0 && stream.isOpen();
    const pause = each.nextChecks.shift() ?? (isWatched ? CHECK_BESIDE_STREAM_MS : CHECK_ALONE_MS);
    each.checkAt = Date.now() + pause;
    onResult();
  }

  /** One question after another, which keeps the load on Polymarket low. */
  async function run(): Promise<void> {
    while (!stop.aborted) {
      const waiting = [...followed.values()].filter(({ result }) => result?.kind !== "won");
      stream.watch(new Set(waiting.flatMap(({ tokens }) => tokens)));
      const next = waiting.toSorted((a, b) => a.checkAt - b.checkAt)[0];
      const pause = Math.min(LONGEST_PAUSE_MS, (next?.checkAt ?? Infinity) - Date.now());
      if (next && pause <= 0) await check(next);
      else await alarm.wait(pause);
    }
  }

  void run();
  return { follow, resultOf: (marketId) => followed.get(marketId)?.result ?? null };
}
