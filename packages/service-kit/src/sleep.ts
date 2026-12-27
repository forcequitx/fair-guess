import { setTimeout as wait } from "node:timers/promises";

const FIRST_DELAY_MS = 1_000;
const LONGEST_DELAY_MS = 30_000;

/** Ends early, without an error, when the service stops. */
export async function sleep(milliseconds: number, stop: AbortSignal): Promise<void> {
  await wait(milliseconds, undefined, { signal: stop }).catch(() => {});
}

/** Doubles with each failure in a row. The random part keeps many clients from returning together. */
export function retryDelay(failures: number): number {
  const longest = Math.min(LONGEST_DELAY_MS, FIRST_DELAY_MS * 2 ** (failures - 1));
  return longest / 2 + (Math.random() * longest) / 2;
}
