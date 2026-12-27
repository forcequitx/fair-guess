import type { Source } from "@fair-guess/kit/market";
import { chanceOf } from "@fair-guess/kit/pool";

import { formatEdge, type Span } from "@/lib/market-text";

const MOST_LABELS = 5;

/** The numbers of the ranges in a span. */
export function rangesOf({ first, last }: Span): number[] {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

export function chanceOfSpan(chances: readonly number[], span: Span): number {
  return chanceOf(chances, rangesOf(span));
}

/** The fewest neighbouring ranges that together have at least this chance. Of several, the likeliest. */
export function likelySpan(chances: readonly number[], share: number): Span {
  let best: Span & { chance: number } = { first: 0, last: chances.length - 1, chance: 1 };
  for (let first = 0; first < chances.length; first++) {
    let chance = 0;
    for (let last = first; last < chances.length; last++) {
      chance += chances[last] ?? 0;
      if (chance < share) continue;
      const change = last - first - (best.last - best.first);
      if (change < 0 || (change === 0 && chance > best.chance)) best = { first, last, chance };
      break;
    }
  }
  return { first: best.first, last: best.last };
}

/** So many neighbouring ranges, grown from the likeliest one. The likelier neighbour joins first, so a
    wider span always holds the narrower ones. */
export function spanAround(chances: readonly number[], width: number): Span {
  let first = chances.indexOf(Math.max(...chances));
  let last = first;
  while (last - first + 1 < Math.min(width, chances.length)) {
    if ((chances[first - 1] ?? -1) > (chances[last + 1] ?? -1)) first--;
    else last++;
  }
  return { first, last };
}

/** The lower and the upper part of a forecast, cut where both are closest to even. */
export function halvesOf(chances: readonly number[]): { lower: Span; upper: Span } {
  let below = 0;
  let cut = { at: 1, distance: Infinity };
  for (let at = 1; at < chances.length; at++) {
    below += chances[at - 1] ?? 0;
    const distance = Math.abs(below - 0.5);
    if (distance < cut.distance) cut = { at, distance };
  }
  return { lower: { first: 0, last: cut.at - 1 }, upper: { first: cut.at, last: chances.length - 1 } };
}

/** The choice after a click on one range in a list. A neighbour joins it, a range at either end leaves
    it, and any other range starts a new one. */
export function pickRange(span: Span, range: number): Span {
  const { first, last } = span;
  if (range === first - 1) return { first: range, last };
  if (range === last + 1) return { first, last: range };
  if (first < last && range === first) return { first: first + 1, last };
  if (first < last && range === last) return { first, last: last - 1 };
  return { first: range, last: range };
}

/** Names for a few places on the axis under the columns. `at` goes from 0 on the left to 1. */
export function axisLabels(source: Source, count: number): { at: number; text: string }[] {
  if (source.kind === "event") {
    const every = Math.ceil(count / MOST_LABELS);
    const start = Math.floor(((count - 1) % every) / 2);
    return source.labels
      .map((text, i) => ({ at: (i + 0.5) / count, text }))
      .filter((_, i) => i % every === start);
  }
  const edges = count - 1;
  const every = Math.ceil(edges / MOST_LABELS);
  const start = Math.floor(((edges - 1) % every) / 2);
  return Array.from({ length: edges }, (_, i) => ({
    at: (i + 1) / count,
    text: formatEdge(source, source.first_edge + i * source.step),
  })).filter((_, i) => i % every === start);
}

/** Where a price or rate lies on that axis. The two outer ranges have no end, so it stops there. */
export function placeOf(source: Source, count: number, rate: number): number | null {
  if (source.kind === "event") return null;
  const place = 1 + (rate - source.first_edge) / source.step;
  return Math.min(count - 0.5, Math.max(0.5, place)) / count;
}
