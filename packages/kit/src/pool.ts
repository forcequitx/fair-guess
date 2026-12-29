import type { Order } from "./market.ts";

/** The pool of a market: what it sells each range for, and how much a trade moves those prices.
    The contract does the same with whole numbers, and its quote is the one that counts. */
export type Pool = { chances: readonly number[]; depth: number };

/** The contract refuses a trade that pushes a range below this chance. */
const LOWEST_CHANCE = 1e-6;
/** Stays a little clear of that limit, because the pool becomes shallower with every second. */
const LIMIT_MARGIN = 0.98;
/** The part of the opening depth that is left at the end of trading. */
const LAST_DEPTH = 0.1;

type PoolTerms = {
  chances: readonly number[];
  opening_depth: number;
  opened_at: number;
  trading_ends_at: number;
};

export function poolAt({ chances, ...terms }: PoolTerms, now: number): Pool {
  const left = (terms.trading_ends_at - now) / (terms.trading_ends_at - terms.opened_at);
  const part = LAST_DEPTH + (1 - LAST_DEPTH) * Math.min(1, Math.max(0, left));
  return { chances, depth: terms.opening_depth * part };
}

/** What the ordered shares cost without the fee, and the pool after them. A sale has a negative value. */
export function fill(
  { chances, depth }: Pool,
  { first, last, shares }: Order,
): { value: number; pool: Pool } {
  const factor = Math.exp(shares / depth);
  const raised = chances.map((chance, i) => (i >= first && i <= last ? chance * factor : chance));
  const total = raised.reduce((sum, chance) => sum + chance, 0);
  return { value: depth * Math.log(total), pool: { chances: raised.map((chance) => chance / total), depth } };
}

/** Whether the contract would accept a trade that leaves the ranges with these chances. */
export function isPriceable(chances: readonly number[]): boolean {
  return Math.min(...chances) * LIMIT_MARGIN >= LOWEST_CHANCE;
}

export function chanceOf(chances: readonly number[], ranges: readonly number[]): number {
  return ranges.reduce((sum, i) => sum + (chances[i] ?? 0), 0);
}

/** How many shares of each of the `ranges` cost `value`. */
export function sharesFor({ chances, depth }: Pool, ranges: readonly number[], value: number): number {
  const chance = chanceOf(chances, ranges);
  if (chance <= 0) return 0;
  return depth * Math.log1p(Math.expm1(value / depth) / chance);
}

/** The most that can be spent on `ranges` before one of the others becomes too unlikely to price. */
export function mostValue({ chances, depth }: Pool, ranges: readonly number[]): number {
  const others = chances.filter((_, i) => !ranges.includes(i));
  if (others.length === 0) return Infinity;
  return Math.max(0, depth * Math.log(Math.min(...others) / LOWEST_CHANCE)) * LIMIT_MARGIN;
}
