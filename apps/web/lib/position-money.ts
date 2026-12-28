import { type Market, type Position, stageOf } from "@fair-guess/kit/market";
import { situationOf } from "@fair-guess/kit/trade";
import { toNumber } from "@fair-guess/kit/units";

import { formatMoney } from "@/lib/format";
import { dueOf, holdingsOf, valueOf } from "@/lib/position";

const SMALLEST_AMOUNT = 0.005;

type MoneyFact = { name: string; value: string };

export type PositionMoney = {
  /** The one number that says most about the position at this stage of its market. */
  main: MoneyFact;
  /** The gain or loss so far. `null` when nothing can be sold. */
  change: number | null;
  rest: MoneyFact[];
};

/** The money side of a position in a few numbers, for its market at this moment. */
export function moneyOf(market: Market, position: Position, now: number): PositionMoney {
  const stage = stageOf(market, now);
  if (position.status === "paid") {
    const name = stage === "refunded" ? "Refunded" : "Received";
    return { main: { name, value: formatMoney(position.payout) }, change: null, rest: [] };
  }

  const spent = toNumber(position.cost);
  const paidIn = { name: "Paid in", value: formatMoney(Math.max(0, spent)) };
  if (stage === "settled" || stage === "refunded") {
    const name = stage === "refunded" ? "Refund" : "Payout";
    const main = { name, value: formatMoney(dueOf(market, position)) };
    return { main, change: null, rest: [paidIn] };
  }

  /** Sales can return more than was paid. The rest waits in the market for the result. */
  const waiting = Math.max(0, -spent);
  const later =
    waiting > SMALLEST_AMOUNT ? [{ name: "Paid after the result", value: formatMoney(waiting) }] : [];
  const atMost = { name: "To win, at most", value: formatMoney(Math.max(...position.shares) + waiting) };
  if (stage !== "open") return { main: atMost, change: null, rest: [paidIn, ...later] };

  const value = valueOf(situationOf(market, position, now), holdingsOf(position.shares));
  const main = { name: "Value now", value: formatMoney(value) };
  return { main, change: value - spent, rest: [paidIn, ...later, atMost] };
}
