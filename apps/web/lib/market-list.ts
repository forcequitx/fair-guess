import { kindOf, type Market, MARKET_KINDS, stageOf } from "@fair-guess/kit/market";
import { type NextOpening, nextOpenings } from "@fair-guess/kit/opening";
import { isRound, timeframeOf } from "@fair-guess/kit/timeframe";

import { EVENT_TOPICS, TOPIC_NAMES, topicOf } from "@/lib/event-topic";
import { marketTitle, marketTopic, TIMEFRAME_TEXT } from "@/lib/market-text";
import { isOurs } from "@/lib/our-markets";
import { KEEPER_ADDRESS } from "@/lib/stellar/config";

/** The sections of the markets page, and the parts that each can be narrowed down to. */
export const SECTIONS = ["all", ...MARKET_KINDS] as const;
export type Section = (typeof SECTIONS)[number];

/** `soon` has markets that do not exist yet. `waiting` begins when trading stops. */
export const LIST_STATES = ["open", "soon", "waiting", "ended"] as const;
export const LIST_STATE_TEXT = {
  open: "Open",
  soon: "Starting soon",
  waiting: "Awaiting result",
  ended: "Results",
};

/** The orders of the open markets. */
export const SORTS = ["featured", "ending", "newest", "traded"] as const;
export type Sort = (typeof SORTS)[number];
export const SORT_TEXT: Record<Sort, string> = {
  featured: "Featured",
  ending: "Ending soon",
  newest: "Newest",
  traded: "Most traded",
};

/** When trading in the open markets ends. */
export const END_TIMES = ["any", "1h", "24h", "7d", "later"] as const;
export type EndTime = (typeof END_TIMES)[number];
export const END_TIME_TEXT: Record<EndTime, string> = {
  any: "Any time",
  "1h": "Within 1 hour",
  "24h": "Within 24 hours",
  "7d": "Within 7 days",
  later: "After 24 hours",
};

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
/** In seconds. A newcomer needs about this long to read a market and to set up a wallet. */
const TIME_TO_TRADE = 5 * 60;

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

export function endsIn(market: Market, time: EndTime, now: number): boolean {
  const left = market.trading_ends_at - now;
  switch (time) {
    case "any":
      return true;
    case "1h":
      return left <= HOUR;
    case "24h":
      return left <= DAY;
    case "7d":
      return left <= 7 * DAY;
    case "later":
      return left > DAY;
  }
}

/** Expects the markets as `inListOrder` gives them. Anyone can open any number of price markets, so in the
    orders that visitors choose, those of others follow the ones of Fair Guess. */
export function sortMarkets(markets: readonly Market[], sort: Sort, now: number): Market[] {
  const oursFirst = (a: Market, b: Market) => Number(isOurs(b)) - Number(isOurs(a));
  const endingFirst = (a: Market, b: Market) => a.trading_ends_at - b.trading_ends_at || a.id - b.id;
  const isEnding = (market: Market) =>
    isRound(market) && now < market.trading_ends_at && market.trading_ends_at - now < TIME_TO_TRADE;
  switch (sort) {
    case "featured":
      return mixParts(markets).toSorted((a, b) => Number(isEnding(a)) - Number(isEnding(b)));
    case "ending":
      return markets.toSorted((a, b) => oursFirst(a, b) || endingFirst(a, b));
    case "newest":
      /** A round opens every few minutes, so the rounds would hide all other new markets. */
      return markets.toSorted(
        (a, b) =>
          oursFirst(a, b) ||
          Number(isRound(a)) - Number(isRound(b)) ||
          b.opened_at - a.opened_at ||
          b.id - a.id,
      );
    case "traded":
      return markets.toSorted((a, b) => oursFirst(a, b) || Number(b.volume - a.volume) || endingFirst(a, b));
  }
}

/** The markets that Fair Guess opens within a day, the first on top. One that is late stays until its
    predecessor closes. */
export function openingsSoon(markets: readonly Market[], now: number): NextOpening[] {
  return nextOpenings(markets, KEEPER_ADDRESS).filter(
    ({ last, opensAt }) => opensAt - now <= DAY && now < last.closes_at,
  );
}

/** Takes one market of each part in turn, so that the many short markets do not fill the first screen. The
    rounds count as one part, whatever their length. Within a part, the order stays. */
function mixParts(markets: readonly Market[]): Market[] {
  const parts = new Map<string, Market[]>();
  for (const market of markets) {
    const name = isRound(market) ? "rounds" : `${kindOf(market.source)} ${partOf(market)}`;
    parts.set(name, [...(parts.get(name) ?? []), market]);
  }
  const lists = [...parts.values()];
  const turns = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: turns }, (_, turn) => lists.flatMap((list) => list[turn] ?? [])).flat();
}

/** In seconds. The first choice is a market that still trades for an hour. */
const TIME_LEFT_CHOICES = [HOUR, 2 * 60, 0];

/** Puts the market first in which traders have the most money. Volume would be a worse sign, because buying
    and selling the same shares again and again raises it for little more than the fee. */
export function byMoneyOfTraders(a: Market, b: Market): number {
  return Number(b.vault - b.backing - (a.vault - a.backing));
}

/** The open market of Fair Guess in which traders have the most money, or the first to close when nobody has
    any in one. */
export function marketOnTop(markets: readonly Market[], now: number): Market | null {
  const open = markets.filter((market) => isOurs(market) && stageOf(market, now) === "open");
  for (const least of TIME_LEFT_CHOICES) {
    const choice = open.filter((market) => market.trading_ends_at - now >= least);
    if (choice.length > 0) return choice.reduce((a, b) => (byMoneyOfTraders(a, b) > 0 ? b : a));
  }
  return null;
}
