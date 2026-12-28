/** The rules of the contract for a price market that anyone can create. Times are in seconds. */

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

export const SHORTEST_MARKET = 8 * MINUTE;
export const LONGEST_MARKET = 90 * DAY;
/** Reflector publishes a price this often, and a market can close only at such a time. */
export const PRICE_INTERVAL = 5 * MINUTE;
/** A market opens only while the last price is not older than this. */
export const OLDEST_OPENING_PRICE = 3 * PRICE_INTERVAL;
/** In dollars. */
export const SMALLEST_POOL = 100;
export const LARGEST_POOL = 100_000;

/** How many prices decide a market of this length. */
export function pricesUsed(duration: number): 1 | 3 | 12 {
  if (duration < 30 * MINUTE) return 1;
  return duration < DAY ? 3 : 12;
}

/** Trading stops for the last quarter of a market, or for longer when the prices that decide the result
    come about earlier. */
export function tradingEnd(opensAt: number, closesAt: number): number {
  const duration = closesAt - opensAt;
  return closesAt - Math.max(Math.floor(duration / 4), pricesUsed(duration) * PRICE_INTERVAL);
}
