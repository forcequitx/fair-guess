import type { Chain } from "@fair-guess/kit/network";

import { retryDelay, sleep } from "./sleep.ts";

/** The network closes a ledger, its block, every 5 to 6 seconds. The next one is asked for before it can be
    there, and then again until it is. Without a first question that comes too early, each ledger would be
    noticed a little later than the one before. */
const NEXT_LEDGER_MS = 4_500;
const ASK_AGAIN_MS = 500;

/** Calls `onLedger` with the number of each new ledger, until `stop`. The RPC server cannot push, and the
    ledger stream of Horizon looks for new ones only every five seconds, so it is up to five seconds late. */
export async function followLedgers(
  chain: Chain,
  onLedger: (sequence: number) => void,
  stop: AbortSignal,
): Promise<void> {
  let newest = 0;
  let failures = 0;
  while (!stop.aborted) {
    const askedAt = Date.now();
    try {
      /** `getLatestLedger` would send the whole ledger with its number, which is up to 1 MB. */
      const { latestLedger } = await chain.server.getHealth();
      failures = 0;
      const isNew = latestLedger > newest;
      if (isNew && !stop.aborted) onLedger(latestLedger);
      newest = Math.max(newest, latestLedger);
      const askNextAt = askedAt + (isNew ? NEXT_LEDGER_MS : ASK_AGAIN_MS);
      await sleep(Math.max(0, askNextAt - Date.now()), stop);
    } catch {
      failures += 1;
      await sleep(retryDelay(failures), stop);
    }
  }
}
