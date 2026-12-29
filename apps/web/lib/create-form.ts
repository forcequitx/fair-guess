import * as v from "valibot";

import { type FeedRate, type Market, type PriceSource, rateFor } from "@fair-guess/kit/market";
import type { PriceMarketTerms } from "@fair-guess/kit/operation";
import { COINS, CURRENCIES, type PriceAsset, usualSpread, workdayClose } from "@fair-guess/kit/price-asset";
import {
  LARGEST_POOL,
  OLDEST_OPENING_PRICE,
  PRICE_INTERVAL,
  SMALLEST_POOL,
  tradingEnd,
} from "@fair-guess/kit/price-market";
import { type Opening, openingAround } from "@fair-guess/kit/ranges";
import type { Result } from "@fair-guess/kit/result";
import { toUnits } from "@fair-guess/kit/units";

import { formatWholeMoney } from "@/lib/format";
import { parseNumber } from "@/lib/ticket";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

type Feed = PriceAsset["feed"];

export const ASSETS: Record<Feed, readonly [PriceAsset, ...PriceAsset[]]> = {
  crypto: COINS,
  currencies: CURRENCIES,
};

/** How far away the result can be. The feeds of currencies can stand still for hours, and a market whose price
    did not move after trading ended is refunded, so currencies have no short lengths. */
export const LENGTHS: Record<Feed, readonly { seconds: number; text: string }[]> = {
  crypto: [
    { seconds: 15 * MINUTE, text: "15 min" },
    { seconds: HOUR, text: "1 hour" },
    { seconds: DAY, text: "1 day" },
  ],
  currencies: [
    { seconds: WEEK, text: "1 week" },
    { seconds: 2 * WEEK, text: "2 weeks" },
    { seconds: 30 * DAY, text: "1 month" },
  ],
};
const FIRST_LENGTH: Record<Feed, number> = { crypto: DAY, currencies: WEEK };

/** How wide the first forecast is, as a multiple of the usual move of the price. */
export const WIDTHS = [
  { factor: 0.6, text: "Narrow" },
  { factor: 1, text: "Usual" },
  { factor: 1.6, text: "Wide" },
] as const;

/** In dollars. */
export const POOLS = [100, 250, 500, 1_000];

/** What stands in the fields. */
export type CreateInput = {
  asset: PriceAsset;
  /** The seconds of one of the `LENGTHS`. */
  length: number;
  /** One of the factors in `WIDTHS`. */
  width: number;
  pool: string;
};

/** The first asset of a feed with its first length. */
export function startOf(feed: Feed): Pick<CreateInput, "asset" | "length"> {
  return { asset: ASSETS[feed][0], length: FIRST_LENGTH[feed] };
}

export const FIRST_INPUT: CreateInput = { ...startOf("crypto"), width: 1, pool: "500" };

/** The pair as a market names it, such as "BTC/USD" or "USD/MXN". */
export function pairOf({ asset, inverted }: PriceAsset): string {
  return inverted ? `USD/${asset}` : `${asset}/USD`;
}

/** A market gets shorter while the wallet waits for a signature, for up to 2 minutes. Without this time,
    one of 15 minutes could end up in the list of those with 10. */
const SIGNING_TIME = 3.5 * MINUTE;

/** When a market of this length closes. Coins have a price every five minutes. Currencies close at a fixed
    hour of a workday, so their market can be a few days shorter. */
export function closeAfter(asset: PriceAsset, seconds: number, now: number): number {
  if (asset.feed === "currencies") return workdayClose(now + seconds, asset.closeHour);
  return Math.ceil((now + seconds + SIGNING_TIME) / PRICE_INTERVAL) * PRICE_INTERVAL;
}

/** The pool in dollars, or why it cannot be used. */
export function readPool(text: string): Result<number, string> {
  const refuse = (error: string) => ({ ok: false, error }) as const;
  const amount = parseNumber(text);
  if (text.trim() !== "" && Number.isNaN(amount)) return refuse("Enter a number, such as 500.");
  if (!(amount >= SMALLEST_POOL && amount <= LARGEST_POOL)) {
    return refuse(
      `The pool must be between ${formatWholeMoney(SMALLEST_POOL)} and ${formatWholeMoney(LARGEST_POOL)}.`,
    );
  }
  if (Math.round(amount * 100) / 100 !== amount) return refuse("The pool can have two decimals at most.");
  return { ok: true, value: amount };
}

/** The price or rate a market would open at. `null` when the last one is too old for the contract. */
export function openingRate(latest: FeedRate | null, asset: PriceAsset, now: number): number | null {
  return latest && now - latest.time <= OLDEST_OPENING_PRICE ? rateFor(asset, latest.price) : null;
}

/** A market as it would be if it opened now, with the field names of a real one. */
export type MarketDraft = Pick<Market, "opened_at" | "trading_ends_at" | "closes_at" | "chances"> & {
  source: PriceSource;
  opening: Opening;
};

export function draftMarket(terms: {
  asset: PriceAsset;
  rate: number;
  /** One of the factors in `WIDTHS`. */
  width: number;
  closesAt: number;
  now: number;
}): MarketDraft {
  const { asset, rate, width, closesAt, now } = terms;
  const opening = openingAround(rate, (rate * usualSpread(asset, closesAt - now) * width) / 100);
  const total = opening.weights.reduce((sum, weight) => sum + weight, 0);
  return {
    source: {
      kind: "price",
      feed: asset.feed,
      asset: asset.asset,
      inverted: asset.inverted,
      opening_rate: rate,
      first_edge: opening.firstEdge,
      step: opening.step,
    },
    opening,
    chances: opening.weights.map((weight) => weight / total),
    opened_at: now,
    trading_ends_at: tradingEnd(now, closesAt),
    closes_at: closesAt,
  };
}

/** A draft with its pool in dollars, which is all that the contract needs. */
export type ReadyMarket = { draft: MarketDraft; pool: number };

export function termsOf({ draft, pool }: ReadyMarket): PriceMarketTerms {
  const { feed, asset, inverted } = draft.source;
  return { ...draft.opening, feed, asset, inverted, backing: toUnits(pool), closesAt: draft.closes_at };
}

/** `id` is `null` when the answer of the contract could not be read. */
export type NewMarket = { id: number | null; hash: string };

/** The number of the new market in what `create_price_markets` returned. */
export function createdMarketId(value: unknown): number | null {
  const numbers = v.safeParse(v.tuple([v.number()]), value);
  return numbers.success ? numbers.output[0] : null;
}
