import type { FeedRate } from "@fair-guess/kit/market";
import type { ListedMarket } from "@fair-guess/kit/market-json";

import { createStore } from "@/lib/store";

/** Everything this browser knows about the markets. Each page adds what the server gave it, and the live
    connection adds every later change. */
export type KnownMarkets = {
  markets: ReadonlyMap<number, ListedMarket>;
  rates: ReadonlyMap<string, FeedRate>;
  /** The number of the first change that counts and of the last one. Every change between them is included.
      Both are `null` while nothing is known. */
  since: number | null;
  until: number | null;
  /** Whether every market without a result was read. The live connection adds the later ones. */
  hasList: boolean;
  /** Whether that list had room for all of them. */
  isComplete: boolean;
};

export type MarketNews = {
  markets: readonly ListedMarket[];
  rates: readonly FeedRate[];
  change: number;
  /** Set for a list of every market without a result. */
  isComplete?: boolean;
};

export const NOTHING_KNOWN: KnownMarkets = {
  markets: new Map(),
  rates: new Map(),
  since: null,
  until: null,
  hasList: false,
  isComplete: false,
};

export const knownMarkets = createStore(NOTHING_KNOWN);

const rateName = ({ feed, asset }: Pick<FeedRate, "feed" | "asset">) => `${feed} ${asset}`;

export function findRate(known: KnownMarkets, source: Pick<FeedRate, "feed" | "asset">): FeedRate | null {
  return known.rates.get(rateName(source)) ?? null;
}

/** Answers can arrive in any order, so only what is newer than the known value counts. */
export function addNews(known: KnownMarkets, news: MarketNews): KnownMarkets {
  const markets = new Map(known.markets);
  for (const market of news.markets) {
    if (market.change > (markets.get(market.id)?.change ?? -1)) markets.set(market.id, market);
  }
  const rates = new Map(known.rates);
  for (const rate of news.rates) {
    if (rate.time > (rates.get(rateName(rate))?.time ?? 0)) rates.set(rateName(rate), rate);
  }
  return {
    markets,
    rates,
    since: known.since ?? news.change,
    /** An answer has some markets only, so later changes of the others can still be missing. */
    until: known.until ?? news.change,
    hasList: known.hasList || news.isComplete !== undefined,
    isComplete: news.isComplete ?? known.isComplete,
  };
}

export function learn(news: MarketNews): void {
  knownMarkets.write(addNews(knownMarkets.read(), news));
}

/** For the live connection, whose messages have every change since the last one. */
export function learnNext(news: MarketNews): void {
  knownMarkets.write({ ...addNews(knownMarkets.read(), news), until: news.change });
}

export function withoutResult(known: KnownMarkets): ListedMarket[] {
  return [...known.markets.values()].filter(({ status }) => status === "open");
}
