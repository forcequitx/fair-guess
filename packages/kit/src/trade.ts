import type { Market, Order, Position } from "./market.ts";
import { fill, mostValue, type Pool, poolAt, sharesFor } from "./pool.ts";
import { isRound } from "./timeframe.ts";
import { toNumber } from "./units.ts";

/** Everything about a market and a trader that decides what a trade costs right now. Money is in dollars. */
export type Situation = {
  pool: Pool;
  /** What the trader holds, one number for each range. */
  shares: readonly number[];
  /** What the trader spent less what sales returned, see `Position` in the contract. */
  spent: number;
};

export type Estimate = {
  orders: Order[];
  fee: number;
  /** The shares and the fee. Negative when the trade sells more than it buys. */
  cost: number;
  /** What leaves the account now. A profit from a sale stays in the market until the result. */
  payment: number;
  /** What the trader holds after the trade. */
  shares: number[];
  spent: number;
  chances: readonly number[];
};

const FEE_SHARE = 0.01;
/** The contract refuses a trade of less than this many dollars. */
export const SMALLEST_TRADE = 0.1;
/** How much worse other trades may make a price between the estimate and the trade. Someone who trades just
    before can take this much, so it is small where prices hardly move within a minute. */
const PRICE_TOLERANCE = 0.005;
const ROUND_PRICE_TOLERANCE = 0.02;
/** The time for reading a price, signing it and the transaction to arrive. */
const LANDING_SECONDS = 60;

export function situationOf(market: Market, position: Position | null, now: number): Situation {
  return {
    pool: poolAt(market, now),
    shares: position?.shares ?? market.chances.map(() => 0),
    spent: position ? toNumber(position.cost) : 0,
  };
}

/** Fills the orders one after another, as the contract does. */
export function estimateTrade(situation: Situation, orders: Order[]): Estimate {
  let { pool } = situation;
  const shares = [...situation.shares];
  let [value, volume] = [0, 0];
  for (const order of orders) {
    const filled = fill(pool, order);
    pool = filled.pool;
    value += filled.value;
    volume += Math.abs(filled.value);
    for (let i = order.first; i <= order.last; i++) shares[i] = (shares[i] ?? 0) + order.shares;
  }
  const fee = volume * FEE_SHARE;
  const cost = value + fee;
  const spent = situation.spent + cost;
  const payment = Math.max(0, spent) - Math.max(0, situation.spent);
  return { orders, fee, cost, payment, shares, spent, chances: pool.chances };
}

/** Buys the same number of shares of each range for `dollars`, fee included. */
export function buy(situation: Situation, ranges: readonly number[], dollars: number): Estimate {
  const shares = sharesFor(situation.pool, ranges, dollars / (1 + FEE_SHARE));
  return estimateTrade(situation, ordersFor(ranges, shares));
}

/** Sells `shares` of each range. */
export function sell(situation: Situation, ranges: readonly number[], shares: number): Estimate {
  return estimateTrade(situation, ordersFor(ranges, -shares));
}

/** The most dollars that `buy` can spend on these ranges, whatever the trader owns. */
export function mostToSpend({ pool }: Situation, ranges: readonly number[]): number {
  return mostValue(pool, ranges) * (1 + FEE_SHARE);
}

/** The cost that a trader signs as the limit. A sale must return at least the negative of it. `cost` is what
    the orders cost at `now`. They cost more later, because the pool gets shallower with every second. */
export function costLimit(market: Market, orders: readonly Order[], cost: number, now: number): number {
  const landing = Math.min(now + LANDING_SECONDS, market.trading_ends_at);
  const highest = Math.max(cost, estimateTrade(situationOf(market, null, landing), [...orders]).cost);
  return highest + Math.abs(highest) * (isRound(market) ? ROUND_PRICE_TOLERANCE : PRICE_TOLERANCE);
}

/** What a position pays when a range wins, less the money that is still in it. */
export function gainAt({ shares, spent }: Pick<Estimate, "shares" | "spent">, range: number): number {
  return (shares[range] ?? 0) - spent;
}

/** One order for each unbroken row of ranges. */
function ordersFor(ranges: readonly number[], shares: number): Order[] {
  const orders: Order[] = [];
  for (const range of ranges.toSorted((a, b) => a - b)) {
    const previous = orders.at(-1);
    if (previous?.last === range - 1) previous.last = range;
    else orders.push({ first: range, last: range, shares });
  }
  return orders;
}
