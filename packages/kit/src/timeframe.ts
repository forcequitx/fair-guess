import type { Market } from "./market.ts";

/** The lengths of price markets. The keeper opens all of them except `2w`, which only visitors choose. */
export const TIMEFRAMES = ["5m", "10m", "15m", "1h", "1d", "1w", "2w", "1mo"] as const;
export type Timeframe = (typeof TIMEFRAMES)[number];

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

/** A price market of each timeframe is shorter than this, from its opening to its close. Trading takes
    only a part of that time, so a market that trades for 5 minutes lasts about 11. */
const SHORTER_THAN: Record<Timeframe, number> = {
  "5m": 11.5 * MINUTE,
  "10m": 16.25 * MINUTE,
  "15m": 40 * MINUTE,
  "1h": 6 * 60 * MINUTE,
  "1d": 3 * DAY,
  "1w": 10 * DAY,
  "2w": 20 * DAY,
  "1mo": Infinity,
};

/** Markets of these lengths close on the day they open, and a new one follows each of them. */
const ROUNDS: readonly Timeframe[] = ["5m", "10m", "15m", "1h"];

/** The timeframe a price market belongs to, whoever opened it. */
export function timeframeOf(market: Pick<Market, "opened_at" | "closes_at">): Timeframe {
  const duration = market.closes_at - market.opened_at;
  return TIMEFRAMES.find((timeframe) => duration < SHORTER_THAN[timeframe]) ?? "1mo";
}

/** Whether this is a price market of an hour or less. */
export function isRound(market: Pick<Market, "source" | "opened_at" | "closes_at">): boolean {
  return market.source.kind === "price" && ROUNDS.includes(timeframeOf(market));
}
