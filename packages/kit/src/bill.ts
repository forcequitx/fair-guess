import type { Order } from "./market.ts";
import { isPriceable } from "./pool.ts";
import { type Edges, rangeAt } from "./ranges.ts";
import { type Estimate, estimateTrade, type Situation, SMALLEST_TRADE } from "./trade.ts";

/** An amount owed in a currency whose market follows units per dollar, such as pesos per dollar. */
export type BillPlan = {
  trade: Estimate;
  /** The bill costs at most this many dollars, protection included, as long as the rate ends at
      `lowestRate` or higher. */
  mostCost: number;
  lowestRate: number;
};

const SEARCH_STEPS = 40;

/** The most dollars that a bill can cost in each range, which is at the lower edge of the range. */
export function billCosts(edges: Edges, count: number, amount: number): number[] {
  return Array.from(
    { length: count },
    (_, i) => amount / (rangeAt(edges, count, i).low ?? lowestRate(edges)),
  );
}

/** The first range has no lower edge, so it counts as wide as the others. */
export function lowestRate({ first_edge, step }: Edges): number {
  return Math.max(step / 2, first_edge - step);
}

/** Finds the lowest limit that `budget` dollars can put on the cost of a bill. Each range gets as many
    shares as the bill can cost above the limit there. `null` means that the budget is too small. */
export function planBill(
  situation: Situation,
  edges: Edges,
  amount: number,
  budget: number,
): BillPlan | null {
  const costs = billCosts(edges, situation.shares.length, amount);
  const tradeFor = (limit: number) => {
    const orders = costs.flatMap((cost, i): Order[] => {
      const shares = cost - limit - (situation.shares[i] ?? 0);
      return shares > 0 ? [{ first: i, last: i, shares }] : [];
    });
    return estimateTrade(situation, orders);
  };

  let [tooLow, limit] = [Math.min(...costs), Math.max(...costs)];
  for (let step = 0; step < SEARCH_STEPS; step++) {
    const middle = (tooLow + limit) / 2;
    const { cost, chances } = tradeFor(middle);
    if (cost <= budget && isPriceable(chances)) limit = middle;
    else tooLow = middle;
  }
  const trade = tradeFor(limit);
  if (trade.cost < SMALLEST_TRADE) return null;
  return { trade, mostCost: limit + trade.spent, lowestRate: lowestRate(edges) };
}
