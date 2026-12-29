import { Address, Contract, nativeToScVal, xdr } from "@stellar/stellar-sdk/base";

import { type EventSource, FEEDS, type Order, type PriceSource } from "./market.ts";
import type { Opening } from "./ranges.ts";
import { toUnits } from "./units.ts";

/** One operation for each function of the market contract that changes something. */
export type Operation = xdr.Operation;

export type PriceMarketTerms = Opening &
  Pick<PriceSource, "feed" | "asset" | "inverted"> & { backing: bigint; closesAt: number };

export type EventMarketTerms = {
  question: Omit<EventSource, "kind">;
  weights: number[];
  backing: bigint;
  closesAt: number;
};

export type TradeTerms = {
  marketId: number;
  trader: string;
  orders: readonly Order[];
  /** The most that the shares and the fee may cost, and the account must hold this much. The contract
      collects it and returns what is above the price. Negative means a sale worth at least this much. */
  maxCost: bigint;
  expiresAt: number;
};

/** Rates have 14 decimals in the contract. The edges of a market need at most seven of them. */
const RATE_UNITS_PER_UNIT = 10_000_000n;

const u32 = (value: number) => xdr.ScVal.scvU32(value);
const u64 = (value: number) => nativeToScVal(BigInt(value), { type: "u64" });
const i128 = (value: bigint) => nativeToScVal(value, { type: "i128" });
const text = (value: string) => nativeToScVal(value, { type: "string" });
const address = (value: string) => Address.fromString(value).toScVal();
const rate = (value: number) => i128(toUnits(value) * RATE_UNITS_PER_UNIT);
const weightList = (weights: readonly number[]) => xdr.ScVal.scvVec(weights.map(u32));

/** The contract expects the fields of a record in alphabetical order. */
const record = (fields: Record<string, xdr.ScVal>) =>
  xdr.ScVal.scvMap(
    Object.keys(fields)
      .sort()
      .flatMap((name) => {
        const val = fields[name];
        return val ? [new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(name), val })] : [];
      }),
  );

export function orderList(orders: readonly Order[]): xdr.ScVal {
  return xdr.ScVal.scvVec(
    orders.map(({ first, last, shares }) =>
      record({ first: u32(first), last: u32(last), shares: i128(toUnits(shares)) }),
    ),
  );
}

/** Opens all of the markets or none. The events of one transaction hold about a dozen of them. */
export function createPriceMarkets(
  contractId: string,
  creator: string,
  markets: readonly PriceMarketTerms[],
): xdr.Operation {
  const terms = markets.map((market) =>
    record({
      feed: u32(FEEDS.indexOf(market.feed)),
      asset: xdr.ScVal.scvSymbol(market.asset),
      inverted: xdr.ScVal.scvBool(market.inverted),
      first_edge: rate(market.firstEdge),
      step: rate(market.step),
      weights: weightList(market.weights),
      backing: i128(market.backing),
      closes_at: u64(market.closesAt),
    }),
  );
  return new Contract(contractId).call("create_price_markets", address(creator), xdr.ScVal.scvVec(terms));
}

export function marketList(marketIds: readonly number[]): xdr.ScVal {
  return xdr.ScVal.scvVec(marketIds.map(u32));
}

export function createEventMarket(contractId: string, terms: EventMarketTerms): xdr.Operation {
  const { title, page, unit, labels } = terms.question;
  return new Contract(contractId).call(
    "create_event_market",
    record({
      title: text(title),
      page: text(page),
      unit: text(unit),
      labels: xdr.ScVal.scvVec(labels.map(text)),
    }),
    weightList(terms.weights),
    i128(terms.backing),
    u64(terms.closesAt),
  );
}

export function trade(contractId: string, terms: TradeTerms): xdr.Operation {
  return new Contract(contractId).call(
    "trade",
    u32(terms.marketId),
    address(terms.trader),
    orderList(terms.orders),
    i128(terms.maxCost),
    u64(terms.expiresAt),
  );
}

export function settle(contractId: string, marketId: number): xdr.Operation {
  return new Contract(contractId).call("settle", u32(marketId));
}

/** Settles the price markets that can be settled and leaves the others as they are. */
export function settleMany(contractId: string, marketIds: readonly number[]): xdr.Operation {
  return new Contract(contractId).call("settle_many", marketList(marketIds));
}

export function settleEvent(contractId: string, marketId: number, range: number): xdr.Operation {
  return new Contract(contractId).call("settle_event", u32(marketId), u32(range));
}

export function refund(contractId: string, marketId: number): xdr.Operation {
  return new Contract(contractId).call("void", u32(marketId));
}

/** Refunds the price markets that can be refunded and leaves the others as they are. */
export function refundMany(contractId: string, marketIds: readonly number[]): xdr.Operation {
  return new Contract(contractId).call("void_many", marketList(marketIds));
}

export function claim(contractId: string, marketId: number, trader: string): xdr.Operation {
  return new Contract(contractId).call("claim", u32(marketId), address(trader));
}

/** Pays the positions that can be paid and leaves the others as they are. */
export function claimMany(contractId: string, marketId: number, traders: readonly string[]): xdr.Operation {
  return new Contract(contractId).call("claim_many", u32(marketId), xdr.ScVal.scvVec(traders.map(address)));
}

export function withdrawPool(contractId: string, marketId: number): xdr.Operation {
  return new Contract(contractId).call("withdraw_pool", u32(marketId));
}
