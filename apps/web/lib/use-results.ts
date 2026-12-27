"use client";

import { useEffect, useState } from "react";

import { kindOf, type Market } from "@fair-guess/kit/market";
import type { ListedMarket } from "@fair-guess/kit/market-json";
import { timeframeOf } from "@fair-guess/kit/timeframe";

import { readResults, type ResultFilter } from "@/lib/api";
import { useKnownMarkets } from "@/lib/use-known-markets";

type Page = { markets: ListedMarket[]; next: string | null };

/** The finished markets of a kind, the latest first. The list grows with each older page that is asked
    for, and with every market that finishes meanwhile. */
export function useResults({ kind, timeframe }: ResultFilter) {
  const known = useKnownMarkets();
  const [page, setPage] = useState<Page | null>(null);
  /** Counts the requests, so that the next one starts when it grows. */
  const [wanted, setWanted] = useState(1);
  const [answered, setAnswered] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);
  const before = page?.next ?? null;

  useEffect(() => {
    if (answered === wanted) return;
    let isCurrent = true;
    readResults({ kind, timeframe }, before).then(
      ({ markets, next }) => {
        if (!isCurrent) return;
        setPage((shown) => ({ markets: [...(shown?.markets ?? []), ...markets], next }));
        setHasFailed(false);
        setAnswered(wanted);
      },
      () => {
        if (!isCurrent) return;
        setHasFailed(true);
        setAnswered(wanted);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [kind, timeframe, before, wanted, answered]);

  const belongs = (market: Market) =>
    market.status !== "open" &&
    (kind === null || kindOf(market.source) === kind) &&
    (timeframe === null || (market.source.kind === "price" && timeframeOf(market) === timeframe));

  /** Older ones than the last of the list come with the next page, in their own order. */
  const oldest = page?.next ? (page.markets.at(-1)?.closes_at ?? 0) : 0;
  const all = new Map(page?.markets.map((market) => [market.id, market]));
  for (const market of known.markets.values()) {
    if (belongs(market) && market.closes_at > oldest) all.set(market.id, market);
  }

  return {
    /** `null` until the first answer. */
    markets: page && [...all.values()].toSorted((a, b) => b.closes_at - a.closes_at || b.id - a.id),
    hasOlder: before !== null,
    isLoading: answered !== wanted,
    /** The last request failed. */
    hasFailed,
    /** Asks for the next page, or once more for one that failed. */
    readMore: () => setWanted(answered + 1),
  };
}
