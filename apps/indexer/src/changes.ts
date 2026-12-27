import { latestChange } from "./progress.ts";
import { changedMarkets, latestRates } from "./records.ts";

/** Whoever missed more than this reads the whole list again, which is smaller. */
const MOST_AT_ONCE = 200;

/** `markets` and `rates` are JSON. */
export type Changes = { change: number; markets: string[]; rates: string };

/** Everything after the change that a visitor knows. `null` when that is too much, and when they know a
    later change than this indexer, which happens only after the database was built again. */
export function changesSince(since: number): Changes | null {
  const change = latestChange();
  const markets = changedMarkets(since, MOST_AT_ONCE + 1);
  if (since > change || markets.length > MOST_AT_ONCE) return null;
  return { change, markets, rates: latestRates() };
}
