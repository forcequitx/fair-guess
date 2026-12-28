import { kindOf, type Market, MARKET_KINDS, stageOf } from "@fair-guess/kit/market";
import { timeframeOf } from "@fair-guess/kit/timeframe";

import { EVENT_TOPICS, TOPIC_NAMES, topicOf } from "@/lib/event-topic";
import { marketTitle, marketTopic, TIMEFRAME_TEXT } from "@/lib/market-text";
import { isOurs } from "@/lib/our-markets";

/** The sections of the markets page, and the parts that each can be narrowed down to. */
export const SECTIONS = ["all", ...MARKET_KINDS] as const;
export type Section = (typeof SECTIONS)[number];

/** `waiting` begins when trading stops. */
export const LIST_STATES = ["open", "waiting", "ended"] as const;
export const LIST_STATE_TEXT = { open: "Open", waiting: "Awaiting result", ended: "Results" };

const PARTS = {
  all: ["all"],
  crypto: ["all", "5m", "10m", "15m", "1h", "1d", "1w", "1mo"],
  currencies: ["all", "1d", "1w", "2w", "1mo"],
  events: ["all", ...EVENT_TOPICS],
} as const;
export type Part = (typeof PARTS)[Section][number];

export function partsOf(section: Section): readonly [Part, ...Part[]] {
  return PARTS[section];
}

export const PART_TEXT: Record<Part, string> = { all: "All", ...TIMEFRAME_TEXT, ...TOPIC_NAMES };

/** The timeframe of a price market, or the topic of a question. */
export function partOf(market: Market): Part {
  return market.source.kind === "event" ? topicOf(market.source) : timeframeOf(market);
}

/** `query` is what the visitor searches for, in lower case. */
export function matchesSearch(market: Market, query: string): boolean {
  return `${marketTitle(market)} ${marketTopic(market)}`.toLowerCase().includes(query);
}

/** Takes one market of each part in turn, so that the many short markets do not fill the first screen.
    Within a part, the order stays. */
export function mixParts(markets: readonly Market[]): Market[] {
  const parts = new Map<string, Market[]>();
  for (const market of markets) {
    const name = `${kindOf(market.source)} ${partOf(market)}`;
    parts.set(name, [...(parts.get(name) ?? []), market]);
  }
  const lists = [...parts.values()];
  const turns = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: turns }, (_, turn) => lists.flatMap((list) => list[turn] ?? [])).flat();
}

/** In seconds. The first choice is a market that still trades for an hour. */
const TIME_LEFT_CHOICES = [60 * 60, 2 * 60, 0];

/** The most traded open market of Fair Guess, or the first to close when nobody has traded yet. */
export function marketOnTop(markets: readonly Market[], now: number): Market | null {
  const open = markets.filter((market) => isOurs(market) && stageOf(market, now) === "open");
  for (const least of TIME_LEFT_CHOICES) {
    const choice = open.filter((market) => market.trading_ends_at - now >= least);
    if (choice.length > 0) return choice.reduce((a, b) => (b.volume > a.volume ? b : a));
  }
  return null;
}
