"use client";

import { createContext, useContext } from "react";

import { kindOf, type Market, type MarketKind, stageOf } from "@fair-guess/kit/market";
import type { ListedMarket } from "@fair-guess/kit/market-json";

import { topicOf } from "@/lib/event-topic";
import { byMoneyOfTraders } from "@/lib/market-list";
import { isOurs } from "@/lib/our-markets";

/** The markets without a result, and when they were read, in Unix seconds. */
export type MarketList = { markets: ListedMarket[]; time: number };
type Shared = { list: MarketList | undefined; hasFailed: boolean };

/** One read serves every part of the landing page. */
export const LandingMarketsContext = createContext<Shared>({ list: undefined, hasFailed: false });

export function useLandingMarkets(): Shared {
  return useContext(LandingMarketsContext);
}

const FEWEST_RANGES = 10;
/** A short market would end while the visitor still reads, and its card would disappear. */
const LEAST_SECONDS_LEFT = 60 * 60;
/** At most two currencies, two coins and two questions about different topics. */
const MOST_OF_A_KIND = 2;

/** Open markets with time left to trade, the one with the most money of traders first. */
export function openQuestions({ markets, time }: MarketList): Market[] {
  const subjects = new Set<string>();
  const countOfKind = new Map<MarketKind, number>();
  return markets
    .filter(
      (market) =>
        isOurs(market) &&
        stageOf(market, time) === "open" &&
        market.trading_ends_at > time + LEAST_SECONDS_LEFT,
    )
    .toSorted(byMoneyOfTraders)
    .filter(({ source }) => {
      const kind = kindOf(source);
      const subject = source.kind === "price" ? source.asset : topicOf(source);
      const count = countOfKind.get(kind) ?? 0;
      if (count === MOST_OF_A_KIND || subjects.has(subject)) return false;
      subjects.add(subject);
      countOfKind.set(kind, count + 1);
      return true;
    });
}

/** The market whose forecast fills the screen. A currency moves calmly, so it is the first choice. */
export function marketInFront(list: MarketList): Market | undefined {
  const detailed = openQuestions(list).filter(({ chances }) => chances.length >= FEWEST_RANGES);
  return detailed.find(({ source }) => source.kind === "price" && source.inverted) ?? detailed[0];
}
