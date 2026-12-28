import { scValToNative } from "@stellar/stellar-sdk/base";
import type { Api } from "@stellar/stellar-sdk/rpc";
import * as v from "valibot";

import { CRYPTO_FEED, CURRENCY_FEED } from "./addresses.ts";
import type { FeedRate, Order } from "./market.ts";
import type { Chain } from "./network.ts";
import { toNumber } from "./units.ts";

/** What the events of the market contract and of Reflector's feeds say. The names are those of the contracts. */

const ROUNDED_CHANCE_ONE = 10_000_000;
const FEED_PRICE_ONE = 1e14;

const tradedValue = v.object({
  orders: v.array(
    v.object({
      first: v.number(),
      last: v.number(),
      shares: v.pipe(v.bigint(), v.transform(toNumber)),
    }),
  ),
  chances: v.array(
    v.pipe(
      v.number(),
      v.transform((chance) => chance / ROUNDED_CHANCE_ONE),
    ),
  ),
  cost: v.bigint(),
});
const claimedValue = v.object({ amount: v.bigint(), delivered: v.boolean() });
const poolWithdrawnValue = v.object({ amount: v.bigint() });
const openedValue = v.object({
  market: v.object({
    chances: v.array(v.pipe(v.bigint(), v.transform(Number))),
  }),
});
/** Every event of the market contract names its market after its own name, and some name a trader. */
const marketTopics = v.tupleWithRest([v.string(), v.number()], v.unknown());
const feedTopics = v.tuple([v.literal("REFLECTOR"), v.literal("update"), v.bigint()]);
const feedValue = v.object({ update_data: v.array(v.tuple([v.unknown(), v.bigint()])) });

/** One line in the history of a market. */
export type MarketEvent = {
  id: string;
  marketId: number;
  type: "opened" | "traded" | "finished" | "claimed";
  /** Unix seconds. */
  time: number;
  hash: string;
  trader: string | null;
  /** The chance of each range after the event, from 0 to 1. */
  chances: number[] | null;
  orders: Order[] | null;
  /** What a trade cost or a claim paid, in the smallest unit. */
  amount: bigint | null;
};

/** What the creator of a market got back from its pool. This happens once for each market. */
export type PoolReturn = Pick<MarketEvent, "marketId" | "time" | "hash"> & { amount: bigint };

export type Changes = {
  events: MarketEvent[];
  poolReturns: PoolReturn[];
  /** The markets and positions whose records are no longer what they were. */
  markets: Set<number>;
  positions: { marketId: number; trader: string }[];
  /** The latest price of each asset that Reflector published. */
  rates: FeedRate[];
  cursor: string;
  /** The last ledger that this answer covers. */
  latestLedger: number;
  /** The answer reached the limit, so more events may follow, even in the same ledger. */
  isFull: boolean;
};

/** Reads what happened after a cursor, or from a ledger when there is no cursor yet. */
export async function readChanges(
  chain: Chain,
  from: { cursor: string } | { startLedger: number },
  limit: number,
): Promise<Changes> {
  const contractIds = [chain.contractId, CURRENCY_FEED, CRYPTO_FEED];
  const page = await chain.server.getEvents({
    filters: [{ type: "contract" as const, contractIds }],
    limit,
    ...from,
  });
  const { cursor, latestLedger } = page;
  const changes: Changes = {
    events: [],
    poolReturns: [],
    markets: new Set(),
    positions: [],
    rates: [],
    cursor,
    latestLedger,
    isFull: page.events.length >= limit,
  };
  const rates = new Map<string, FeedRate>();
  for (const event of page.events) {
    const contract = String(event.contractId);
    if (contract === chain.contractId) addMarketEvent(event, changes);
    else for (const rate of ratesOf(event, contract)) rates.set(`${rate.feed} ${rate.asset}`, rate);
  }
  changes.rates = [...rates.values()];
  return changes;
}

function addMarketEvent(event: Api.EventResponse, changes: Changes): void {
  const topics = v.safeParse(
    marketTopics,
    event.topic.map((topic): unknown => scValToNative(topic)),
  );
  if (!topics.success) return;
  const [name, marketId, third] = topics.output;
  const trader = typeof third === "string" ? third : null;
  changes.markets.add(marketId);
  if (trader) changes.positions.push({ marketId, trader });
  const value: unknown = scValToNative(event.value);
  const place = { marketId, time: Date.parse(event.ledgerClosedAt) / 1000, hash: event.txHash };
  if (name === "pool_withdrawn") {
    changes.poolReturns.push({ ...place, amount: v.parse(poolWithdrawnValue, value).amount });
    return;
  }
  const line = describe(name, value);
  if (line) changes.events.push({ id: event.id, ...place, trader, ...line });
}

type Line = Pick<MarketEvent, "type" | "chances" | "orders" | "amount">;

/** Events that belong in no history give `null`. */
function describe(name: string, value: unknown): Line | null {
  const nothing = { chances: null, orders: null, amount: null };
  switch (name) {
    case "market_opened": {
      const weights = v.parse(openedValue, value).market.chances;
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      return { ...nothing, type: "opened", chances: weights.map((weight) => weight / total) };
    }
    case "traded": {
      const { chances, orders, cost } = v.parse(tradedValue, value);
      return { type: "traded", chances, orders, amount: cost };
    }
    case "claimed": {
      const { amount, delivered } = v.parse(claimedValue, value);
      /** Money the trader could not receive is still waiting, and gives another event when it arrives. */
      return delivered ? { ...nothing, type: "claimed", amount } : null;
    }
    case "price_settled":
    case "event_settled":
    case "refunded":
      return { ...nothing, type: "finished" };
    default:
      return null;
  }
}

function ratesOf(event: Api.EventResponse, contract: string): FeedRate[] {
  const topics = v.safeParse(
    feedTopics,
    event.topic.map((topic): unknown => scValToNative(topic)),
  );
  const value = v.safeParse(feedValue, scValToNative(event.value));
  if (!topics.success || !value.success) return [];
  const feed = contract === CURRENCY_FEED ? "currencies" : "crypto";
  const time = Number(topics.output[2]) / 1000;
  return value.output.update_data.flatMap(([asset, price]) =>
    typeof asset === "string" ? [{ feed, asset, price: Number(price) / FEED_PRICE_ONE, time }] : [],
  );
}
