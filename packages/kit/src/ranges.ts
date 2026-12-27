import { chanceBelow } from "./normal.ts";

/** The rates a range of a price market covers. The first has no `low` and the last has no `high`. */
export type Range = { low: number | null; high: number | null };

/** Where the ranges of a price market lie, see `PriceSource` in the contract. */
export type Edges = { first_edge: number; step: number };

/** What a price market opens with. The chances are in proportion to the weights. */
export type Opening = { firstEdge: number; step: number; weights: number[] };

/** Steps that people read easily, for each power of ten. */
const ROUND_STEPS = [1, 2, 2.5, 5, 10];
const STEPS_PER_SPREAD = 2.5;
/** A round step may be this much smaller than the wanted one before the next larger one is taken. */
const SMALLEST_PART = 0.75;
const REACH_IN_SPREADS = 3;
/** This part of the weights is shared by all ranges, so that none starts almost impossible. */
const EVEN_PART = 0.05;
const WEIGHT_TOTAL = 1_000_000;

export function rangeAt({ first_edge, step }: Edges, count: number, index: number): Range {
  const low = first_edge + (index - 1) * step;
  return { low: index === 0 ? null : low, high: index === count - 1 ? null : low + step };
}

/** Round ranges around `rate`, with the chances of a bell. `spread` is the bell's standard deviation,
    in the unit of the rate. */
export function openingAround(rate: number, spread: number): Opening {
  const wanted = spread / STEPS_PER_SPREAD;
  const power = 10 ** Math.floor(Math.log10(wanted));
  const step = (ROUND_STEPS.find((round) => round * power >= wanted * SMALLEST_PART) ?? 10) * power;
  const firstEdge = Math.max(1, Math.ceil((rate - REACH_IN_SPREADS * spread) / step)) * step;
  const inner = Math.ceil((rate + REACH_IN_SPREADS * spread - firstEdge) / step);

  const below = (edge: number) => chanceBelow((firstEdge + edge * step - rate) / spread);
  const chances = [below(0)];
  for (let edge = 0; edge < inner; edge++) chances.push(below(edge + 1) - below(edge));
  chances.push(1 - below(inner));
  return { firstEdge, step, weights: toWeights(chances) };
}

/** Whole numbers for the contract. Chances that do not add up to 1 are scaled. */
export function toWeights(chances: readonly number[]): number[] {
  const total = chances.reduce((sum, chance) => sum + chance, 0);
  const even = EVEN_PART / chances.length;
  return chances.map((chance) => Math.round(WEIGHT_TOTAL * ((1 - EVEN_PART) * (chance / total) + even)));
}
