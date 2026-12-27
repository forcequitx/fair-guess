"use client";

import { useCallback } from "react";

import type { ListedMarket } from "@fair-guess/kit/market-json";

import { readMarketEvents } from "@/lib/api";
import { useLatestRead } from "@/lib/use-latest-read";

/** Every change of the market reads the history again, so the pause is only for a change that was missed. */
const EVERY_MS = 5 * 60_000;
/** Enough for the chart. The list of trades shows only the newest of them. */
const NEWEST = 500;

/** The trades, the result and the payments of one market, newest first. */
export function useMarketHistory({ id, change }: ListedMarket) {
  const read = useCallback(() => readMarketEvents(id, NEWEST), [id]);
  return useLatestRead(read, EVERY_MS, change);
}
