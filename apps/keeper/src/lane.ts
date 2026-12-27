import { setAlarm } from "@fair-guess/service-kit/alarm";
import { errorText } from "@fair-guess/service-kit/error-text";

import { log } from "./report.ts";

/** The RPC server may answer from a computer that does not know the last transaction yet, so what was
    just worked on is left alone for this long. */
const REST_MS = 15_000;
const PAUSE_AFTER_ERROR_MS = 5_000;

/** The most urgent job, or how long nothing is due. `items` names what the job works on. */
export type Next =
  | { kind: "job"; items: readonly string[]; run: () => Promise<unknown> }
  | { kind: "idle"; milliseconds: number; endsWithLedger: boolean };

export type IsResting = (item: string) => boolean;

export type Lane = {
  run: () => Promise<void>;
  /** Looks for a job at once. */
  wake: () => void;
  onLedger: () => void;
  /** When the lane last looked or worked without an error. */
  lastGoodAt: () => number;
};

/** The work of one account, which can send one transaction at a time. The lane does its most urgent job,
    then looks again. */
export function openLane(look: (isResting: IsResting) => Promise<Next>, stop: AbortSignal): Lane {
  const alarm = setAlarm(stop);
  const restsUntil = new Map<string, number>();
  let waitsForLedger = false;
  let lastGoodAt = Date.now();

  function isResting(item: string): boolean {
    return (restsUntil.get(item) ?? 0) > Date.now();
  }

  async function step(): Promise<void> {
    const next = await look(isResting);
    lastGoodAt = Date.now();
    if (next.kind === "job") {
      await next.run();
      lastGoodAt = Date.now();
      for (const [item, end] of restsUntil) if (end <= lastGoodAt) restsUntil.delete(item);
      for (const item of next.items) restsUntil.set(item, lastGoodAt + REST_MS);
      return;
    }
    waitsForLedger = next.endsWithLedger;
    await alarm.wait(next.milliseconds);
    waitsForLedger = false;
  }

  async function run(): Promise<void> {
    while (!stop.aborted) {
      try {
        await step();
      } catch (error) {
        log(`a step failed: ${errorText(error)}`);
        await alarm.wait(PAUSE_AFTER_ERROR_MS);
      }
    }
  }

  return {
    run,
    wake: alarm.ring,
    onLedger: () => {
      if (waitsForLedger) alarm.ring();
    },
    lastGoodAt: () => lastGoodAt,
  };
}
