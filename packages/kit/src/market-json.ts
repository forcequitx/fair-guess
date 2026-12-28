import * as v from "valibot";

import { FEEDS, type Market, MARKET_STATUSES, type Position, POSITION_STATUSES } from "./market.ts";

/** Markets and positions as the indexer sends them. Money is text, because JSON has no whole numbers
    this large. The field names are those of the contract. */

const CHANCE_DECIMALS = 8;

export const moneyJson = v.pipe(
  v.string(),
  v.regex(/^-?\d+$/),
  v.transform((text) => BigInt(text)),
);

const priceSource = v.object({
  kind: v.literal("price"),
  feed: v.picklist(FEEDS),
  asset: v.string(),
  inverted: v.boolean(),
  opening_rate: v.number(),
  first_edge: v.number(),
  step: v.number(),
});

const eventSource = v.object({
  kind: v.literal("event"),
  title: v.string(),
  page: v.string(),
  unit: v.string(),
  labels: v.array(v.string()),
});

/** A market, and the number of the change that made it what it is. A higher number is newer. */
export type ListedMarket = Market & { change: number };

export const marketJson: v.GenericSchema<unknown, ListedMarket> = v.object({
  id: v.number(),
  change: v.number(),
  source: v.variant("kind", [priceSource, eventSource]),
  creator: v.string(),
  chances: v.array(v.number()),
  backing: moneyJson,
  opening_depth: v.number(),
  opened_at: v.number(),
  trading_ends_at: v.number(),
  closes_at: v.number(),
  vault: moneyJson,
  volume: moneyJson,
  trades: v.number(),
  traders: v.number(),
  unpaid_positions: v.number(),
  status: v.picklist(MARKET_STATUSES),
  result: v.number(),
  closing_rate: v.number(),
});

export const positionJson: v.GenericSchema<unknown, Position> = v.object({
  shares: v.array(v.number()),
  cost: moneyJson,
  payout: moneyJson,
  status: v.picklist(POSITION_STATUSES),
});

export const rateJson = v.object({
  feed: v.picklist(FEEDS),
  asset: v.string(),
  price: v.number(),
  time: v.number(),
});

export function writeMarket(market: ListedMarket): string {
  return write({ ...market, chances: roundChances(market.chances, CHANCE_DECIMALS) });
}

export function writePosition(position: Position): string {
  return write(position);
}

export function roundChances(chances: readonly number[], decimals: number): number[] {
  return chances.map((chance) => Number(chance.toFixed(decimals)));
}

function write(value: object): string {
  return JSON.stringify(value, (_, part: unknown) => (typeof part === "bigint" ? String(part) : part));
}
