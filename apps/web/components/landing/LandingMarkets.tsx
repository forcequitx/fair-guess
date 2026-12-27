"use client";

import type { ReactNode } from "react";

import { readMarkets } from "@/lib/api";
import { LandingMarketsContext, type MarketList } from "@/lib/landing-markets";
import { useLatestRead } from "@/lib/use-latest-read";

const EVERY_MS = 60_000;

async function readList(): Promise<MarketList> {
  const { markets } = await readMarkets();
  return { markets, time: Math.floor(Date.now() / 1000) };
}

export function LandingMarkets({ children }: { children: ReactNode }) {
  const { value: list, hasFailed } = useLatestRead(readList, EVERY_MS);
  return <LandingMarketsContext value={{ list, hasFailed }}>{children}</LandingMarketsContext>;
}
