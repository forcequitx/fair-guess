"use client";

import type { Market } from "@fair-guess/kit/market";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { readMarkets } from "@/lib/api";
import { learn, withoutResult } from "@/lib/known-markets";
import { nextMarket } from "@/lib/our-markets";
import { useKnownMarkets, useMarketTime } from "@/lib/use-known-markets";
import { useLatestRead } from "@/lib/use-latest-read";

const RETRY_MS = 20_000;

async function learnList(): Promise<void> {
  learn(await readMarkets());
}

/** Leads from a market that takes no more trades to the open one on the same price. */
export function NextMarketLink({ market }: { market: Market }) {
  const known = useKnownMarkets();
  const now = useMarketTime();
  /** The page of one market knows only that one at first. */
  useLatestRead(known.hasList ? null : learnList, RETRY_MS);
  const next = nextMarket(market, withoutResult(known), now);
  if (!next) return null;
  return (
    <ButtonLink href={`/markets/${next.id}`} isWide>
      Trade the next market
    </ButtonLink>
  );
}
