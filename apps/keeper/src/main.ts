import { errorText } from "@fair-guess/service-kit/error-text";
import { followLedgers } from "@fair-guess/service-kit/ledgers";
import { sleep } from "@fair-guess/service-kit/sleep";

import { chain } from "./accounts.ts";
import { findQuestions, nextResolverJob } from "./event-markets.ts";
import { followResults } from "./event-results.ts";
import { openLane } from "./lane.ts";
import { keeper, resolver } from "./own-accounts.ts";
import { nextKeeperJob } from "./price-markets.ts";
import { log, warn } from "./report.ts";

const QUESTIONS_MS = 30 * 60_000;
/** After a search that failed. Doubles with each one in a row. */
const QUESTIONS_AGAIN_MS = 60_000;
const HEALTH_CHECK_MS = 60_000;
const STUCK_AFTER_MS = 10 * 60_000;

const stopping = new AbortController();
const stop = stopping.signal;
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    log("stopping after the current step");
    stopping.abort();
  });
}

const keeperLane = openLane((isResting) => nextKeeperJob(keeper, isResting), stop);
const results = followResults(() => resolverLane.wake(), stop);
const resolverLane = openLane((isResting) => nextResolverJob(results, isResting), stop);

async function lookForQuestions(): Promise<void> {
  let failures = 0;
  while (!stop.aborted) {
    try {
      failures = (await findQuestions()) ? 0 : failures + 1;
      resolverLane.wake();
    } catch (error) {
      failures += 1;
      log(`the search for questions failed: ${errorText(error)}`);
    }
    const pause = failures === 0 ? QUESTIONS_MS : QUESTIONS_AGAIN_MS * 2 ** (failures - 1);
    await sleep(Math.min(QUESTIONS_MS, pause), stop);
  }
}

/** Ends the process when a lane stands still. systemd or `npm start` then starts it again. */
async function watchHealth(): Promise<void> {
  while (!stop.aborted) {
    await sleep(HEALTH_CHECK_MS, stop);
    const lastGoodAt = Math.min(keeperLane.lastGoodAt(), resolverLane.lastGoodAt());
    if (stop.aborted || Date.now() - lastGoodAt < STUCK_AFTER_MS) continue;
    await warn("nothing has worked for 10 minutes, so the keeper starts again");
    process.exit(1);
  }
}

log(`started with keeper ${keeper.address} and resolver ${resolver.address}`);
await Promise.all([
  followLedgers(chain, keeperLane.onLedger, stop),
  keeperLane.run(),
  resolverLane.run(),
  lookForQuestions(),
  watchHealth(),
]);
