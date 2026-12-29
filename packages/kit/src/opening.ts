import type { Market } from "./market.ts";
import { isRound, timeframeOf } from "./timeframe.ts";

/** When markets open. Times are in seconds. */

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

/** The keeper opens the next market on a price this long before trading in the last one stops, so that
    there is always one to trade. */
export const OPENING_OVERLAP = MINUTE;

/** A market is new for this part of its trading time, and for a day at most. */
const NEW_PART = 1 / 4;

/** Whether a market has opened a short while ago. A round never counts, because one opens every few minutes. */
export function isNew(
  market: Pick<Market, "source" | "status" | "opened_at" | "trading_ends_at" | "closes_at">,
  now: number,
): boolean {
  const { status, opened_at: opened, trading_ends_at: tradingEnds } = market;
  if (status !== "open" || now < opened || isRound(market)) return false;
  return now - opened < Math.min(DAY, (tradingEnds - opened) * NEW_PART);
}

/** `last` is the latest market on a price, and `opensAt` is when the keeper should open the one after it. */
export type NextOpening = { last: Market; opensAt: number };

/** The next market of every price and timeframe that `creator` keeps open, the earliest first. Questions
    about events are missing, because nobody knows when the next one appears. */
export function nextOpenings(markets: readonly Market[], creator: string): NextOpening[] {
  const latest = new Map<string, Market>();
  for (const market of markets) {
    if (market.creator !== creator || market.source.kind !== "price") continue;
    const name = `${market.source.asset} ${timeframeOf(market)}`;
    const known = latest.get(name);
    if (!known || market.closes_at > known.closes_at) latest.set(name, market);
  }
  return [...latest.values()]
    .map((last) => ({ last, opensAt: openingAfter(last) }))
    .toSorted((a, b) => a.opensAt - b.opensAt || a.last.id - b.last.id);
}

/** Trading in a round of 15 minutes or an hour stops some seconds before a whole minute, and the keeper
    waits for that minute. */
function openingAfter({ trading_ends_at: tradingEnds }: Market): number {
  return Math.ceil((tradingEnds - OPENING_OVERLAP) / MINUTE) * MINUTE;
}
