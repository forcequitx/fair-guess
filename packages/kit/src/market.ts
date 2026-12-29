import * as v from "valibot";

import { toNumber } from "./units.ts";

/** Field names are those of the contract. Money stays in its smallest unit, seven decimals. */

/** In the order of `Feed` in the contract. */
export const FEEDS = ["currencies", "crypto"] as const;
const CHANCE_ONE = 2 ** 62;
const RATE_ONE = 1e14;

const money = v.bigint();
const time = v.pipe(v.bigint(), v.transform(Number));
const rate = v.pipe(
  v.bigint(),
  v.transform((value) => Number(value) / RATE_ONE),
);

const priceSourceSchema = v.object({
  feed: v.pipe(
    v.picklist([0, 1]),
    v.transform((feed) => FEEDS[feed]),
  ),
  asset: v.string(),
  inverted: v.boolean(),
  opening_rate: rate,
  first_edge: rate,
  step: rate,
});

const eventSourceSchema = v.object({
  title: v.string(),
  page: v.string(),
  unit: v.string(),
  labels: v.array(v.string()),
});

export const sourceSchema = v.union([
  v.pipe(
    v.tuple([v.literal("Price"), priceSourceSchema]),
    v.transform(([, price]) => ({ kind: "price" as const, ...price })),
  ),
  v.pipe(
    v.tuple([v.literal("Event"), eventSourceSchema]),
    v.transform(([, event]) => ({ kind: "event" as const, ...event })),
  ),
]);

export const MARKET_STATUSES = ["open", "settled", "refunded"] as const;
export const POSITION_STATUSES = ["open", "paid", "waiting"] as const;

export const marketSchema = v.object({
  creator: v.string(),
  /** One for each range, from 0 to 1. */
  chances: v.array(
    v.pipe(
      v.bigint(),
      v.transform((value) => Number(value) / CHANCE_ONE),
    ),
  ),
  backing: money,
  opening_depth: v.pipe(v.bigint(), v.transform(toNumber)),
  opened_at: time,
  trading_ends_at: time,
  closes_at: time,
  vault: money,
  volume: money,
  trades: v.number(),
  traders: v.number(),
  unpaid_positions: v.number(),
  status: v.pipe(
    v.picklist([0, 1, 2]),
    v.transform((status) => MARKET_STATUSES[status]),
  ),
  result: v.number(),
  closing_rate: rate,
});

export const positionSchema = v.object({
  shares: v.array(v.pipe(v.bigint(), v.transform(toNumber))),
  cost: money,
  payout: money,
  status: v.pipe(
    v.picklist([0, 1, 2]),
    v.transform((status) => POSITION_STATUSES[status]),
  ),
});

/** `payment` is what leaves the trader's account now. It is negative when money comes back. */
export const quoteSchema = v.object({ fee: money, cost: money, payment: money });

export type Source = v.InferOutput<typeof sourceSchema>;
export type PriceSource = Extract<Source, { kind: "price" }>;
export type EventSource = Extract<Source, { kind: "event" }>;
export type Market = v.InferOutput<typeof marketSchema> & { id: number; source: Source };
export type Position = v.InferOutput<typeof positionSchema>;
export type Quote = v.InferOutput<typeof quoteSchema>;

/** The sections of the site: the two feeds, and questions from Polymarket. */
export const MARKET_KINDS = [...FEEDS, "events"] as const;
export type MarketKind = (typeof MARKET_KINDS)[number];

export function kindOf(source: Source): MarketKind {
  return source.kind === "event" ? "events" : source.feed;
}

/** Lists show this many open markets of one creator, the newest. Fair Guess itself has no such limit. */
export const LISTED_PER_CREATOR = 10;

/** So many positions are paid in one transaction. Its events may take 16 KB, and a payment takes less than
    0.6 KB of it. */
export const PAID_TOGETHER = 20;

/** A price that Reflector published, in dollars for one of the asset. `time` is in Unix seconds. */
export type FeedRate = { feed: (typeof FEEDS)[number]; asset: string; price: number; time: number };

/** The price or rate in the direction the market follows, such as pesos per dollar. */
export function rateFor({ inverted }: Pick<PriceSource, "inverted">, price: number): number {
  return inverted ? 1 / price : price;
}

/** Buys `shares` of every range from `first` to `last`, or sells them when the number is negative. */
export type Order = { first: number; last: number; shares: number };

/** `closing` is the time after trading stops and before the market closes. */
export type MarketStage = "open" | "closing" | "waiting" | "settled" | "refunded";

export function stageOf(
  market: Pick<Market, "status" | "trading_ends_at" | "closes_at">,
  now: number,
): MarketStage {
  if (market.status !== "open") return market.status;
  if (now < market.trading_ends_at) return "open";
  return now < market.closes_at ? "closing" : "waiting";
}
