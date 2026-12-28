"use client";

import { useCallback } from "react";

import type { ListedMarket } from "@fair-guess/kit/market-json";

import { type CreatedMarket, readCreatorMarkets } from "@/lib/api";
import { knownMarkets } from "@/lib/known-markets";
import type { Shared } from "@/lib/stellar/own-account";
import { useLatestRead } from "@/lib/use-latest-read";
import { useStore } from "@/lib/use-store";

/** The live connection brings every change of these markets, so this pace is only for one that was missed. */
const EVERY_MS = 60_000;

/** Reads the markets that an account created. The parts of the app share one read through `useOwnMarkets`. */
export function useCreatedMarkets(address: string | null): Shared<CreatedMarket[]> {
  const known = useStore(knownMarkets);
  const read = useCallback(() => readCreatorMarkets(address ?? ""), [address]);
  const live = [...known.markets.values()].filter(({ creator }) => creator === address);
  /** The live connection does not say what came back from a pool, so each change reads the list again. */
  const version = Math.max(0, ...live.map(({ change }) => change));
  const created = useLatestRead(address ? read : null, EVERY_MS, version);
  return { ...created, value: created.value && withLive(created.value, live) };
}

/** Puts newer records in place of older ones, and adds the markets that were created after the read. */
function withLive(created: readonly CreatedMarket[], live: readonly ListedMarket[]): CreatedMarket[] {
  const all = new Map(created.map((each) => [each.market.id, each]));
  for (const market of live) {
    const saved = all.get(market.id);
    if (saved && saved.market.change >= market.change) continue;
    /** The pool has just come back. The next answer brings the record together with the amount. */
    if (saved && !saved.pool_return && market.status !== "open" && market.vault === 0n) continue;
    all.set(market.id, { market, pool_return: saved?.pool_return ?? null });
  }
  return [...all.values()].toSorted((a, b) => b.market.id - a.market.id);
}
