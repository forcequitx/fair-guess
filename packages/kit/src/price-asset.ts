/** The prices that a market can follow with Reflector's feeds, and how far each usually moves.
    `weekSpread` is the usual distance between the price now and a week later, in percent. */

export const COINS = [
  { feed: "crypto", asset: "BTC", inverted: false, weekSpread: 7 },
  { feed: "crypto", asset: "ETH", inverted: false, weekSpread: 8.8 },
  { feed: "crypto", asset: "SOL", inverted: false, weekSpread: 9.5 },
  { feed: "crypto", asset: "XRP", inverted: false, weekSpread: 10 },
  { feed: "crypto", asset: "XLM", inverted: false, weekSpread: 9.7 },
] as const;

/** `closeHour` is the hour, UTC, at which the feed of the currency usually moves on workdays. It can stand
    still for some hours at any time. The contract refunds a market when that lasted 12 hours or longer. */
export const CURRENCIES = [
  { feed: "currencies", asset: "EUR", inverted: false, weekSpread: 0.9, closeHour: 16 },
  { feed: "currencies", asset: "GBP", inverted: false, weekSpread: 0.9, closeHour: 11.5 },
  { feed: "currencies", asset: "CAD", inverted: true, weekSpread: 0.9, closeHour: 13 },
  { feed: "currencies", asset: "MXN", inverted: true, weekSpread: 1.7, closeHour: 12.5 },
  { feed: "currencies", asset: "BRL", inverted: true, weekSpread: 2.2, closeHour: 17.5 },
] as const;

export type Coin = (typeof COINS)[number];
export type Currency = (typeof CURRENCIES)[number];
export type PriceAsset = Coin | Currency;

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
/** Currencies do not trade on these days, given as month and day. */
const HOLIDAYS = ["12-25", "01-01"];

/** How far the price usually ends from where it started after so many seconds, in percent. Without a trend,
    the distance grows with the square root of the time. */
export function usualSpread({ weekSpread }: Pick<PriceAsset, "weekSpread">, seconds: number): number {
  return weekSpread * Math.sqrt(seconds / WEEK);
}

/** The given hour, UTC, on the day of `time`. */
export function closeOf(time: number, hour: number): number {
  return Math.floor(time / DAY) * DAY + hour * HOUR;
}

/** Whether currencies trade on the day of `time`, UTC. */
function isWorkday(time: number): boolean {
  const date = new Date(time * 1000);
  const isWeekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
  return !isWeekend && !HOLIDAYS.includes(date.toISOString().slice(5, 10));
}

/** The hour on the day of `time`. A weekend or a holiday moves back to the workday before. */
export function workdayClose(time: number, hour: number): number {
  const close = closeOf(time, hour);
  return isWorkday(close) ? close : workdayClose(close - DAY, hour);
}
