import type { Market } from "@fair-guess/kit/market";
import { poolAt } from "@fair-guess/kit/pool";
import { toNumber } from "@fair-guess/kit/units";

import type { CreatedMarket, HistoryEvent } from "@/lib/api";
import { poolProfitOf } from "@/lib/created-market";
import { holdingsOf, profitOf, valueOf } from "@/lib/position";
import type { OwnTrades } from "@/lib/stellar/own-account";

export type ProfitPoint = { time: number; profit: number };
/** `source` tells apart what a wallet has in a market as its trader and as its creator. */
type Step = ProfitPoint & { source: string };

/** The profit or loss of a wallet after each own trade, after each result, and now. Between those moments
    the prices are not known, so they have no point. */
export function profitPoints(
  { positions, events }: OwnTrades,
  created: readonly CreatedMarket[],
  now: number,
): ProfitPoint[] {
  const steps = positions
    .flatMap((own): Step[] => {
      const { market } = own;
      const trades = events.filter(({ type, market_id: id }) => type === "traded" && id === market.id);
      return [
        ...stepsOf(market, trades.toReversed()),
        {
          source: `trader ${market.id}`,
          time: market.status === "open" ? now : market.closes_at,
          profit: profitOf(own, now),
        },
      ];
    })
    .concat(created.flatMap(poolStepsOf))
    .toSorted((a, b) => a.time - b.time);
  const [first] = steps;
  if (!first) return [];

  const latest = new Map<string, number>();
  const points: ProfitPoint[] = [{ time: first.time, profit: 0 }];
  for (const { source, time, profit } of steps) {
    latest.set(source, profit);
    points.push({ time, profit: [...latest.values()].reduce((sum, part) => sum + part, 0) });
  }
  const last = points.at(-1) ?? { time: now, profit: 0 };
  /** The clock of the network can be a little ahead of the visitor's. */
  return [...points, { time: Math.max(now, last.time), profit: last.profit }];
}

/** A pool has no step until its result is paid, because nobody knows before what will be left of it. */
function poolStepsOf(created: CreatedMarket): Step[] {
  const { id, opened_at: opened, closes_at: closes } = created.market;
  const profit = poolProfitOf(created);
  if (profit === null) return [];
  const source = `creator ${id}`;
  return [
    { source, time: opened, profit: 0 },
    { source, time: closes, profit },
  ];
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
      {
        source: `trader ${market.id}`,
        time,
        profit: valueOf({ pool, shares, spent }, holdingsOf(shares)) - spent,
      },
    ];
  });
}
