import * as v from "valibot";

import { type FeedRate, type Market, type PriceSource, rateFor } from "@fair-guess/kit/market";
import type { PriceMarketTerms } from "@fair-guess/kit/operation";
import {
  closeOf,
  COINS,
  CURRENCIES,
  isWorkday,
  type PriceAsset,
  usualSpread,
  workdayClose,
} from "@fair-guess/kit/price-asset";
import {
  LARGEST_POOL,
  LONGEST_MARKET,
  OLDEST_OPENING_PRICE,
  PRICE_INTERVAL,
  SHORTEST_MARKET,
  SMALLEST_POOL,
  tradingEnd,
} from "@fair-guess/kit/price-market";
import { type Opening, openingAround } from "@fair-guess/kit/ranges";
import type { Result } from "@fair-guess/kit/result";
import { toUnits } from "@fair-guess/kit/units";

import { toDateText } from "@/lib/bill-form";
import { formatClock, formatWholeMoney } from "@/lib/format";
import { parseNumber } from "@/lib/ticket";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/** A market gets shorter while its transaction waits for a signature, which it does for two minutes at most. */
const SHORTEST_CHOICE = SHORTEST_MARKET + 2 * MINUTE;

type Feed = PriceAsset["feed"];

export const ASSETS: Record<Feed, readonly [PriceAsset, ...PriceAsset[]]> = {
  crypto: COINS,
  currencies: CURRENCIES,
};

/** How far away the result can be with one click, in seconds. */
export const LENGTHS: Record<Feed, readonly { seconds: number; text: string }[]> = {
  crypto: [
    { seconds: 15 * MINUTE, text: "15 min" },
    { seconds: HOUR, text: "1 hour" },
    { seconds: DAY, text: "1 day" },
    { seconds: WEEK, text: "1 week" },
    { seconds: 30 * DAY, text: "1 month" },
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

/** A length moves on with the clock. The text of the field stays as the visitor left it. */
export type ResultChoice = { kind: "length"; seconds: number } | { kind: "typed"; text: string };

/** What stands in the fields. */
export type CreateInput = {
  asset: PriceAsset;
  result: ResultChoice;
  /** One of the factors in `WIDTHS`. */
  width: number;
  pool: string;
};

/** The first asset of a feed with its first length. */
export function startOf(feed: Feed): Pick<CreateInput, "asset" | "result"> {
  return { asset: ASSETS[feed][0], result: { kind: "length", seconds: FIRST_LENGTH[feed] } };
}

export const FIRST_INPUT: CreateInput = { ...startOf("crypto"), width: 1, pool: "500" };

/** The pair as a market names it, such as "BTC/USD" or "USD/MXN". */
export function pairOf({ asset, inverted }: PriceAsset): string {
  return inverted ? `USD/${asset}` : `${asset}/USD`;
}

/** When a market of this length closes. Coins have a price every five minutes. Currencies close at a fixed
    hour of a workday, so their market can be a few days shorter. */
function closeAfter(asset: PriceAsset, seconds: number, now: number): number {
  if (asset.feed === "currencies") return workdayClose(now + seconds, asset.closeHour);
  return Math.ceil((now + seconds) / PRICE_INTERVAL) * PRICE_INTERVAL;
}

/** The close of a currency that falls on this day in the visitor's own time zone. The hour is fixed in UTC,
    where that day can be the one before or after. */
function closeOnDay(dateText: string, closeHour: number): number | null {
  const noon = Date.parse(`${dateText}T12:00:00Z`) / 1000;
  if (Number.isNaN(noon)) return null;
  const sameDay = closeOf(noon, closeHour);
  const closes = [sameDay, sameDay - DAY, sameDay + DAY];
  return closes.find((close) => toDateText(close) === dateText) ?? sameDay;
}

/** What the field for the result shows: a day for currencies, and a day with a time for coins. */
export function resultText(choice: ResultChoice, asset: PriceAsset, now: number): string {
  if (choice.kind === "typed") return choice.text;
  const close = closeAfter(asset, choice.seconds, now);
  const day = toDateText(close);
  return asset.feed === "currencies" ? day : `${day}T${formatClock(close)}`;
}

function closeOfChoice(choice: ResultChoice, asset: PriceAsset, now: number): number | null {
  if (choice.kind === "length") return closeAfter(asset, choice.seconds, now);
  if (asset.feed === "currencies") return closeOnDay(choice.text, asset.closeHour);
  /** A date with a time and without an offset is read in the visitor's own time zone. */
  const time = Date.parse(choice.text) / 1000;
  return Number.isNaN(time) ? null : time;
}

/** When the market closes, in Unix seconds, or why it cannot close then. */
export function readResult(choice: ResultChoice, asset: PriceAsset, now: number): Result<number, string> {
  const refuse = (error: string) => ({ ok: false, error }) as const;
  const close = closeOfChoice(choice, asset, now);
  if (close === null) return refuse("Choose when the result comes.");
  if (close - now < SHORTEST_CHOICE) return refuse("The result must be at least 10 minutes away.");
  if (close - now > LONGEST_MARKET) return refuse("The result can be at most 90 days away.");
  if (close % PRICE_INTERVAL !== 0) return refuse("Choose a full five minutes, such as 17:05.");
  if (asset.feed === "currencies" && !isWorkday(close)) {
    return refuse("Currencies do not trade on that day. Choose another one.");
  }
  return { ok: true, value: close };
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
