import type { Market } from "@fair-guess/kit/market";
import { poolAt } from "@fair-guess/kit/pool";
import { toNumber } from "@fair-guess/kit/units";

import type { HistoryEvent, OwnPosition } from "@/lib/api";
import { holdingsOf, profitOf, valueOf } from "@/lib/position";

export type ProfitPoint = { time: number; profit: number };
type Step = ProfitPoint & { marketId: number };

/** The profit or loss of a trader after each own trade, after each result, and now. Between those moments
    the prices are not known, so they have no point. */
export function profitPoints(
  positions: readonly OwnPosition[],
  events: readonly HistoryEvent[],
  now: number,
): ProfitPoint[] {
  const steps = positions
    .flatMap((own): Step[] => {
      const { market } = own;
      const trades = events.filter(({ type, market_id: id }) => type === "traded" && id === market.id);
      return [
        ...stepsOf(market, trades.toReversed()),
        {
          marketId: market.id,
          time: market.status === "open" ? now : market.closes_at,
          profit: profitOf(own, now),
        },
      ];
    })
    .toSorted((a, b) => a.time - b.time);
  const [first] = steps;
  if (!first) return [];

  const latest = new Map<number, number>();
  const points: ProfitPoint[] = [{ time: first.time, profit: 0 }];
  for (const { marketId, time, profit } of steps) {
    latest.set(marketId, profit);
    points.push({ time, profit: [...latest.values()].reduce((sum, part) => sum + part, 0) });
  }
  const last = points.at(-1) ?? { time: now, profit: 0 };
  /** The clock of the network can be a little ahead of the visitor's. */
  return [...points, { time: Math.max(now, last.time), profit: last.profit }];
}

/** `trades` are the trader's own in one market, oldest first. */
function stepsOf(market: Market, trades: readonly HistoryEvent[]): Step[] {
  const shares = market.chances.map(() => 0);
  let spent = 0;
  return trades.flatMap(({ time, chances, orders, amount }): Step[] => {
    if (!chances || !orders || amount === null) return [];
    for (const { first, last, shares: change } of orders) {
      for (let i = first; i <= last; i++) shares[i] = (shares[i] ?? 0) + change;
    }
    spent += toNumber(amount);
    const pool = poolAt({ ...market, chances }, time);
    return [
      { marketId: market.id, time, profit: valueOf({ pool, shares, spent }, holdingsOf(shares)) - spent },
    ];
  });
}
