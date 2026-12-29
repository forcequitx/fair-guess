import type { Market } from "@fair-guess/kit/market";
import { OPENING_OVERLAP } from "@fair-guess/kit/opening";
import type { PriceMarketTerms } from "@fair-guess/kit/operation";
import {
  closeOf,
  type Coin,
  COINS,
  CURRENCIES,
  type Currency,
  workdayClose,
} from "@fair-guess/kit/price-asset";
import { openingAround } from "@fair-guess/kit/ranges";
import { type Timeframe, timeframeOf } from "@fair-guess/kit/timeframe";
import { toUnits } from "@fair-guess/kit/units";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

type Kind = Pick<PriceMarketTerms, "feed" | "asset" | "inverted"> & {
  timeframe: Timeframe;
  /** In dollars. */
  backing: number;
  /** How far the price usually ends from where it started, in percent. */
  spread: number;
  isRound?: boolean;
  /** `null` when it is too late for this round and too early for the next. */
  closesAt: (now: number) => number | null;
};

/** Markets that follow one another at round times. Each closes at a multiple of `period`, and trading
    stops `closed` seconds before. In that time the contract waits for the prices that decide. The shortest
    rounds have the smallest pools, because the price of Reflector is old for the largest part of them. */
const ROUNDS: readonly (Pick<Kind, "timeframe" | "spread" | "backing"> & {
  period: number;
  closed: number;
})[] = [
  { timeframe: "5m", period: 5 * MINUTE, closed: 5 * MINUTE, spread: 0.3, backing: 500 },
  { timeframe: "10m", period: 10 * MINUTE, closed: 5 * MINUTE, spread: 0.36, backing: 500 },
  { timeframe: "15m", period: 15 * MINUTE, closed: 5 * MINUTE, spread: 0.4, backing: 1_000 },
  { timeframe: "1h", period: HOUR, closed: 20 * MINUTE, spread: 0.8, backing: 1_000 },
];
/** In dollars. The contract accepts no smaller pool. */
const SMALLEST_BACKING = 100;
/** A round is left out when more than this part of its trading time has passed. */
const LATEST_PART = 0.2;

const DAY_SPREADS: Record<Coin["asset"], number> = { BTC: 3.1, ETH: 3.5, SOL: 3.7, XRP: 3.9, XLM: 4 };
/** In hours of the day, UTC. */
const COIN_CLOSE = 17;
/** A daily market lasts from 20 to 44 hours. */
const LEAST_DAY = 20 * HOUR;

/** The currencies with a market of a month as well. */
const MONTH_SPREADS: Partial<Record<Currency["asset"], number>> = { MXN: 3.5, BRL: 4.5 };

const KINDS: readonly Kind[] = [
  ...COINS.flatMap(({ weekSpread, ...coin }): Kind[] => {
    return [
      ...ROUNDS.map(({ period, closed, ...round }) => ({
        ...coin,
        ...round,
        isRound: true,
        closesAt: (now: number) => roundClose(now, period, closed),
      })),
      {
        ...coin,
        timeframe: "1d",
        spread: DAY_SPREADS[coin.asset],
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
  ...CURRENCIES.flatMap(({ weekSpread, closeHour, ...currency }): Kind[] => {
    const week: Kind = {
      ...currency,
      timeframe: "1w",
      spread: weekSpread,
      backing: 2_000,
      closesAt: (now) => workdayClose(now + 7 * DAY, closeHour),
    };
    const monthSpread = MONTH_SPREADS[currency.asset];
    if (monthSpread === undefined) return [week];
    const closesAt = (now: number) => workdayClose(now + 30 * DAY, closeHour);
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
        (market.closes_at >= closesAt || now < market.trading_ends_at - OPENING_OVERLAP),
    );
    return isCovered ? [] : [{ kind, closesAt }];
  });
}

/** When the next of these markets needs a successor. `Infinity` when none does. */
export function nextOpening(markets: readonly Market[], creator: string, now: number): number {
  const moments = markets
    .filter((market) => market.creator === creator)
    .map(({ trading_ends_at }) => trading_ends_at - OPENING_OVERLAP);
  return Math.min(Infinity, ...moments.filter((moment) => moment > now));
}

/** A market of this kind with ranges around the latest rate. A round gets the smallest pool while
    `isBraking`. */
export function priceMarketTerms(
  { kind, closesAt }: DueKind,
  rate: number,
  isBraking: boolean,
): PriceMarketTerms {
  const { feed, asset, inverted, backing, spread, isRound } = kind;
  return {
    feed,
    asset,
    inverted,
    backing: toUnits(isBraking && isRound ? SMALLEST_BACKING : backing),
    closesAt,
    ...openingAround(rate, (rate * spread) / 100),
  };
}

/** The close of the round that takes trades now or within the overlap. */
export function roundClose(now: number, period: number, closed: number): number | null {
  const close = (Math.floor((now + OPENING_OVERLAP + closed) / period) + 1) * period;
  return close - closed - now >= period * (1 - LATEST_PART) ? close : null;
}
