import type { Market } from "@fair-guess/kit/market";

import type { HistoryEvent } from "@/lib/api";

export type ChancePoint = { time: number; chances: readonly number[] };

const HOUR = 3_600;

/** How far back a chart looks. The first option is the whole life of the market. */
export const CHART_SPANS = ["all", "1h", "6h", "1d", "1w"] as const;
export type ChartSpan = (typeof CHART_SPANS)[number];
const SPAN_SECONDS: Record<ChartSpan, number> = {
  all: Infinity,
  "1h": HOUR,
  "6h": 6 * HOUR,
  "1d": 24 * HOUR,
  "1w": 7 * 24 * HOUR,
};

/** The spans that are shorter than what the market has behind it. */
export function usefulSpans(market: Market, now: number): ChartSpan[] {
  const age = Math.min(now, market.closes_at) - market.opened_at;
  return CHART_SPANS.filter((span) => span === "all" || SPAN_SECONDS[span] < age);
}

/** The chances after each trade, oldest first, from the start of the span until now. */
export function chancePoints(
  market: Market,
  events: readonly HistoryEvent[],
  span: ChartSpan,
  now: number,
): ChancePoint[] {
  const end = Math.max(market.opened_at + 1, Math.min(now, market.closes_at));
  const start = Math.max(market.opened_at, end - SPAN_SECONDS[span]);
  const known = events.flatMap(({ time, chances }) => (chances ? [{ time, chances }] : [])).toReversed();
  const before = known.findLast(({ time }) => time <= start) ?? known[0];
  return [
    ...(before ? [{ time: Math.max(start, before.time), chances: before.chances }] : []),
    ...known.filter(({ time }) => time > start && time <= end),
    { time: end, chances: market.chances },
  ];
}

/** The numbers of the most likely ranges, the likeliest first. */
export function likeliest(chances: readonly number[], most: number): number[] {
  return chances
    .map((_, i) => i)
    .toSorted((a, b) => (chances[b] ?? 0) - (chances[a] ?? 0) || a - b)
    .slice(0, most);
}
