"use client";

import { createContext, useContext } from "react";

import { rateFor, type Source } from "@fair-guess/kit/market";

import { findRate, type KnownMarkets, NOTHING_KNOWN } from "@/lib/known-markets";
import { useNow } from "@/lib/use-now";

/** Trading ends on whole minutes, so this pace shows it in time. */
const CLOCK_STEP = 5;

export const KnownMarketsContext = createContext<KnownMarkets>(NOTHING_KNOWN);

/** What the server gave this page, with every change since then. */
export function useKnownMarkets(): KnownMarkets {
  return useContext(KnownMarketsContext);
}

/** The time by which markets open and close, in Unix seconds. */
export function useMarketTime(): number {
  return useNow(CLOCK_STEP);
}

/** The latest price or rate of a market. `null` for events, and while the feed has none. */
export function useRate(source: Source): number | null {
  const known = useKnownMarkets();
  if (source.kind === "event") return null;
  const latest = findRate(known, source);
  return latest && rateFor(source, latest.price);
}
