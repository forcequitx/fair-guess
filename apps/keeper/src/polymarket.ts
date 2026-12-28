import * as v from "valibot";

import { fetchJson } from "@fair-guess/service-kit/fetch-json";

import { type Question, readRanges } from "./question.ts";

const API_URL = "https://gamma-api.polymarket.com";
const LONGEST_LIST = 20;

/** Lists come as JSON inside a string. */
const textList = v.pipe(v.string(), v.parseJson(), v.array(v.string()));

/** Every range of a question is a yes/no market of its own. */
const eventSchema = v.object({
  slug: v.string(),
  title: v.string(),
  closed: v.boolean(),
  startTime: v.nullish(v.string()),
  endDate: v.string(),
  markets: v.array(
    v.object({
      groupItemTitle: v.optional(v.string(), ""),
      closed: v.boolean(),
      outcomes: v.optional(textList, '["Yes", "No"]'),
      outcomePrices: v.optional(textList, '["0", "0"]'),
      clobTokenIds: v.optional(textList, "[]"),
    }),
  ),
});

type PolymarketEvent = v.InferOutput<typeof eventSchema>;

/** `range` is the place of the winner in the saved list. `changed` means that the list is no longer the same. */
export type Outcome =
  { kind: "waiting" } | { kind: "unclear" } | { kind: "changed" } | { kind: "won"; range: number };

/** The questions of a series that are still open. */
export async function openQuestions(seriesId: number): Promise<Question[]> {
  const events = await readEvents({
    series_id: String(seriesId),
    closed: "false",
    limit: String(LONGEST_LIST),
  });
  return events.flatMap((event) => toQuestion(event) ?? []);
}

/** The result of a question whose saved ranges have these labels, and the tokens by which the live
    connection names the ranges that are still open. `null` when Polymarket no longer has the question. */
export async function readResult(
  page: string,
  labels: readonly string[],
): Promise<{ outcome: Outcome; tokens: string[] } | null> {
  const events = await readEvents({ slug: page });
  const event = events.find(({ slug }) => slug === page);
  if (!event) return null;
  const tokens = event.markets.flatMap(({ closed, clobTokenIds }) => (closed ? [] : clobTokenIds));
  return { outcome: outcomeOf(event, labels), tokens };
}

/** A result counts only when every range is closed, one has the value 1, all others have 0, and the
    ranges are still the saved ones. Polymarket lists them in any order. */
export function outcomeOf(
  event: { closed: boolean; markets: readonly Omit<PolymarketEvent["markets"][number], "clobTokenIds">[] },
  labels: readonly string[],
): Outcome {
  if (!event.closed || !event.markets.every(({ closed }) => closed)) return { kind: "waiting" };
  const values = event.markets.map(priceOfYes);
  const winners = event.markets.filter((_, i) => values[i] === 1);
  const isClear = winners.length === 1 && values.every((value) => value === 0 || value === 1);
  if (!winners[0] || !isClear) return { kind: "unclear" };
  const listed = event.markets.map(({ groupItemTitle }) => groupItemTitle).sort();
  const saved = labels.toSorted();
  const isSameList = listed.length === saved.length && listed.every((label, i) => label === saved[i]);
  return isSameList ? { kind: "won", range: labels.indexOf(winners[0].groupItemTitle) } : { kind: "changed" };
}

/** From 0 to 1, or `NaN` when the market has no "Yes". Such a question is never opened or settled. */
function priceOfYes({
  outcomes,
  outcomePrices,
}: Pick<PolymarketEvent["markets"][number], "outcomes" | "outcomePrices">): number {
  return Number(outcomePrices[outcomes.indexOf("Yes")]);
}

function toQuestion(event: PolymarketEvent): Question | null {
  const ranges = readRanges(
    event.markets.map((market) => ({ label: market.groupItemTitle, chance: priceOfYes(market) })),
  );
  const endsAt = toSeconds(event.endDate);
  const startsAt = event.startTime ? toSeconds(event.startTime) : null;
  if (!ranges || endsAt === null || (event.startTime && startsAt === null)) return null;
  return { page: event.slug, title: event.title, startsAt, endsAt, ranges };
}

/** Unix seconds of a date string, or `null` when it is not a date, so a question without a real end or
    start is left out instead of becoming `NaN`. */
function toSeconds(text: string): number | null {
  const ms = Date.parse(text);
  return Number.isNaN(ms) ? null : ms / 1000;
}

/** No series has more open questions than one page holds. */
async function readEvents(query: Record<string, string>): Promise<PolymarketEvent[]> {
  const answer = await fetchJson(new URL(`${API_URL}/events/keyset?${new URLSearchParams(query)}`));
  return v.parse(v.object({ events: v.array(eventSchema) }), answer).events;
}
