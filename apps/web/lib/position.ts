import { type Market, type Position, stageOf } from "@fair-guess/kit/market";
import { estimateTrade, type Situation, situationOf } from "@fair-guess/kit/trade";
import { toNumber, toUnits } from "@fair-guess/kit/units";

import type { Span } from "@/lib/market-text";

/** Neighbouring ranges of which a trader holds the same number of shares. */
export type Holding = Span & { shares: number };

/** Fewer shares than this pay less than a cent, so they are not shown. */
const FEWEST_SHARES = 0.01;
const ROUNDING = 1e-6;

export function holdingsOf(shares: readonly number[]): Holding[] {
  const holdings: Holding[] = [];
  shares.forEach((held, i) => {
    if (held < FEWEST_SHARES) return;
    const previous = holdings.at(-1);
    if (previous?.last === i - 1 && Math.abs(previous.shares - held) < ROUNDING) previous.last = i;
    else holdings.push({ first: i, last: i, shares: held });
  });
  return holdings;
}

/** What selling these shares now would bring, after the fee. */
export function valueOf(situation: Situation, holdings: readonly Holding[]): number {
  if (holdings.length === 0) return 0;
  const orders = holdings.map(({ first, last, shares }) => ({ first, last, shares: -shares }));
  return Math.max(0, -estimateTrade(situation, orders).cost);
}

/** A trader who sold everything has nothing left to win, except a profit that waits for the result. */
export function isSoldOut({ shares, cost }: Position): boolean {
  return holdingsOf(shares).length === 0 && cost >= 0n;
}

/** What a finished market owes for a position, by the same rule as `claim` in the contract. */
export function dueOf({ status, result }: Market, { shares, cost }: Position): bigint {
  if (status === "refunded") return cost > 0n ? cost : 0n;
  return toUnits(shares[result] ?? 0) + (cost < 0n ? -cost : 0n);
}

type Own = { market: Market; position: Position };

/** What a position is worth to its trader now: the sale of its shares, or what a finished market still
    owes. Once trading has stopped, a share counts as much as its last chance. */
export function worthOf({ market, position }: Own, now: number): number {
  if (position.status === "paid") return 0;
  if (market.status !== "open") return toNumber(dueOf(market, position));
  const waiting = Math.max(0, -toNumber(position.cost));
  if (stageOf(market, now) === "open") {
    return valueOf(situationOf(market, position, now), holdingsOf(position.shares)) + waiting;
  }
  return position.shares.reduce((sum, held, i) => sum + held * (market.chances[i] ?? 0), waiting);
}

/** What a position gained or lost until now, collected or not. */
export function profitOf(own: Own, now: number): number {
  const { cost, payout, status } = own.position;
  return (status === "paid" ? toNumber(payout) : worthOf(own, now)) - Math.max(0, toNumber(cost));
}
