import { planBill } from "@fair-guess/kit/bill";
import type { PriceSource } from "@fair-guess/kit/market";
import { openingAround } from "@fair-guess/kit/ranges";
import { buy, gainAt, type Situation } from "@fair-guess/kit/trade";

import type { Span } from "@/lib/market-text";

/** The market of every example: a one-month peso market as the keeper opens it, at 20 pesos per dollar
    and with a $5,000 pool. Every number in the guide is worked out from it. */
export const EXAMPLE_POOL = 5_000;
const RATE = 20;
/** As in the keeper, 3.5% of the rate. */
const SPREAD = 0.7;

const { firstEdge, step, weights } = openingAround(RATE, SPREAD);
const total = weights.reduce((sum, weight) => sum + weight, 0);
const chances = weights.map((weight) => weight / total);

export const EXAMPLE_SOURCE: PriceSource = {
  kind: "price",
  feed: "currencies",
  asset: "MXN",
  inverted: true,
  opening_rate: RATE,
  first_edge: firstEdge,
  step,
};

export const EXAMPLE_MARKET: Situation = {
  pool: { chances, depth: EXAMPLE_POOL / Math.log(1 / Math.min(...chances)) },
  shares: chances.map(() => 0),
  spent: 0,
};

/** The ranges from 19 up to 20 pesos per dollar. */
export const EXAMPLE_SPAN: Span = spanBetween(19, 20);
export const EXAMPLE_BUDGET = 50;

/** The ranges between two edges of the example market. */
export function spanBetween(low: number, high: number): Span {
  const rangeFrom = (edge: number) => Math.round((edge - firstEdge) / step) + 1;
  return { first: rangeFrom(low), last: rangeFrom(high) - 1 };
}

/** The purchase of the example trader, worked out by the same code as real ones. */
export function examplePurchase() {
  const { first, last } = EXAMPLE_SPAN;
  const ranges = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const estimate = buy(EXAMPLE_MARKET, ranges, EXAMPLE_BUDGET);
  return {
    chance: ranges.reduce((sum, i) => sum + (chances[i] ?? 0), 0),
    shares: estimate.shares[first] ?? 0,
    fee: estimate.fee,
    cost: estimate.cost,
    gain: gainAt(estimate, first),
  };
}

/** 400,000 pesos, owed on the day the example market closes. */
export const EXAMPLE_BILL = 400_000;
export const EXAMPLE_BILL_BUDGET = 500;

/** The trade that puts the lowest limit on the cost of the example bill. */
export function exampleBillPlan() {
  const plan = planBill(EXAMPLE_MARKET, EXAMPLE_SOURCE, EXAMPLE_BILL, EXAMPLE_BILL_BUDGET);
  if (!plan) throw new Error("the example bill has no plan");
  return plan;
}
