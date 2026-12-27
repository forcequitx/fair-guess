import type { Market } from "@fair-guess/kit/market";
import type { PriceMarketTerms } from "@fair-guess/kit/operation";
import { openingAround } from "@fair-guess/kit/ranges";
import { type Timeframe, timeframeOf } from "@fair-guess/kit/timeframe";
import { toUnits } from "@fair-guess/kit/units";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The next market of a kind opens this long before trading in the last one stops, so that there is
    always one to trade. */
const OVERLAP = MINUTE;

type Kind = Pick<PriceMarketTerms, "feed" | "asset" | "inverted"> & {
  timeframe: Timeframe;
  /** In dollars. */
  backing: number;
  /** How far the price usually ends from where it started, in percent. */
  spread: number;
  /** `null` when it is too late for this round and too early for the next. */
  closesAt: (now: number) => number | null;
};

/** Markets that follow one another at round times. Each closes at a multiple of `period`, and trading
    stops `closed` seconds before. In that time the contract waits for the prices that decide. */
const ROUNDS: readonly { timeframe: Timeframe; period: number; closed: number; spread: number }[] = [
  { timeframe: "5m", period: 5 * MINUTE, closed: 5 * MINUTE, spread: 0.3 },
  { timeframe: "10m", period: 10 * MINUTE, closed: 5 * MINUTE, spread: 0.36 },
  { timeframe: "15m", period: 15 * MINUTE, closed: 5 * MINUTE, spread: 0.4 },
  { timeframe: "1h", period: HOUR, closed: 20 * MINUTE, spread: 0.8 },
];
/** A round is left out when more than this part of its trading time has passed. */
const LATEST_PART = 0.2;

const COINS = [
  { asset: "BTC", daySpread: 3.1, weekSpread: 7 },
  { asset: "ETH", daySpread: 3.5, weekSpread: 8.8 },
  { asset: "SOL", daySpread: 3.7, weekSpread: 9.5 },
  { asset: "XRP", daySpread: 3.9, weekSpread: 10 },
  { asset: "XLM", daySpread: 4, weekSpread: 9.7 },
] as const;
/** In hours of the day, UTC. */
const COIN_CLOSE = 17;
/** A daily market lasts from 20 to 44 hours. */
const LEAST_DAY = 20 * HOUR;

/** `close` is the hour, UTC, at which the feed of the currency moved on every workday of a measured week.
    At other times it can stand still, and then the market is refunded. */
const CURRENCIES = [
  { asset: "EUR", inverted: false, close: 16, weekSpread: 0.9, monthSpread: null },
  { asset: "GBP", inverted: false, close: 11.5, weekSpread: 0.9, monthSpread: null },
  { asset: "CAD", inverted: true, close: 13, weekSpread: 0.9, monthSpread: null },
  { asset: "MXN", inverted: true, close: 12.5, weekSpread: 1.7, monthSpread: 3.5 },
  { asset: "BRL", inverted: true, close: 17.5, weekSpread: 2.2, monthSpread: 4.5 },
] as const;
/** Currencies do not trade on these days, given as month and day. */
const HOLIDAYS = ["12-25", "01-01"];

const KINDS: readonly Kind[] = [
  ...COINS.flatMap(({ asset, daySpread, weekSpread }): Kind[] => {
    const coin = { feed: "crypto", asset, inverted: false } as const;
    return [
      ...ROUNDS.map(({ timeframe, spread, period, closed }) => ({
        ...coin,
        timeframe,
        spread,
        backing: 1_000,
        closesAt: (now: number) => roundClose(now, period, closed),
      })),
      {
        ...coin,
        timeframe: "1d",
        spread: daySpread,
        backing: 2_000,
        closesAt: (now) => closeOf(now + LEAST_DAY + DAY - COIN_CLOSE * HOUR, COIN_CLOSE),
      },
      {
        ...coin,
        timeframe: "1w",
        spread: weekSpread,
        backing: 5_000,
        closesAt: (now) => closeOf(now + 7 * DAY, COIN_CLOSE),
      },
    ];
  }),
  ...CURRENCIES.flatMap(({ asset, inverted, close, weekSpread, monthSpread }): Kind[] => {
    const currency = { feed: "currencies", asset, inverted } as const;
    const week: Kind = {
      ...currency,
      timeframe: "1w",
      spread: weekSpread,
      backing: 2_000,
      closesAt: (now) => workdayClose(now + 7 * DAY, close),
    };
    if (monthSpread === null) return [week];
    const closesAt = (now: number) => workdayClose(now + 30 * DAY, close);
    return [week, { ...currency, timeframe: "1mo", spread: monthSpread, backing: 5_000, closesAt }];
  }),
];

/** A kind of market that should have a new one, and when that one closes. */
export type DueKind = { kind: Kind; closesAt: number };

export function dueKinds(markets: readonly Market[], creator: string, now: number): DueKind[] {
  return KINDS.flatMap((kind) => {
    const closesAt = kind.closesAt(now);
    if (closesAt === null) return [];
    const isCovered = markets.some(
      (market) =>
        market.creator === creator &&
        market.source.kind === "price" &&
        market.source.asset === kind.asset &&
        timeframeOf(market) === kind.timeframe &&
        (market.closes_at >= closesAt || now < market.trading_ends_at - OVERLAP),
    );
    return isCovered ? [] : [{ kind, closesAt }];
  });
}

/** When the next of these markets needs a successor. `Infinity` when none does. */
export function nextOpening(markets: readonly Market[], creator: string, now: number): number {
  const moments = markets
    .filter((market) => market.creator === creator)
    .map(({ trading_ends_at }) => trading_ends_at - OVERLAP);
  return Math.min(Infinity, ...moments.filter((moment) => moment > now));
}

/** A market of this kind with ranges around the latest rate. */
export function priceMarketTerms({ kind, closesAt }: DueKind, rate: number): PriceMarketTerms {
  const { feed, asset, inverted, backing, spread } = kind;
  return {
    feed,
    asset,
    inverted,
    backing: toUnits(backing),
    closesAt,
    ...openingAround(rate, (rate * spread) / 100),
  };
}

/** The close of the round that takes trades now or within the overlap. */
export function roundClose(now: number, period: number, closed: number): number | null {
  const close = (Math.floor((now + OVERLAP + closed) / period) + 1) * period;
  return close - closed - now >= period * (1 - LATEST_PART) ? close : null;
}

/** The given hour, UTC, on the day of `time`. */
function closeOf(time: number, hour: number): number {
  return Math.floor(time / DAY) * DAY + hour * HOUR;
}

/** A weekend or a holiday moves back to the workday before. */
export function workdayClose(time: number, hour: number): number {
  const close = closeOf(time, hour);
  const date = new Date(close * 1000);
  const isWeekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
  const isHoliday = HOLIDAYS.includes(date.toISOString().slice(5, 10));
  return isWeekend || isHoliday ? workdayClose(close - DAY, hour) : close;
}
