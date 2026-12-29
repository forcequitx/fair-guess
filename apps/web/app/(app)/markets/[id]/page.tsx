import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import * as v from "valibot";

import { KnownMarketsProvider } from "@/components/market/KnownMarketsProvider";
import { MarketSkeleton } from "@/components/market/MarketSkeleton";
import { MarketView } from "@/components/market/MarketView";
import { formatChance } from "@/lib/format";
import { spanLabel, titleWithoutTime, unitOf } from "@/lib/market-text";
import { chanceOfSpan, likelySpan } from "@/lib/range-choice";
import { findMarket } from "@/queries/markets";

/** The contract numbers its markets from 1. */
const idSchema = v.pipe(v.string(), v.regex(/^[1-9]\d{0,8}$/), v.transform(Number));

const ABOUT = "A live market on one future number on Stellar testnet.";
/** Most markets live for a few minutes, so search engines have no use for them. */
const robots = { index: false };

/** Names the question, so that a tab or a shared link shows which market it leads to. */
export async function generateMetadata({ params }: PageProps<"/markets/[id]">): Promise<Metadata> {
  const id = v.safeParse(idSchema, (await params).id);
  const news = id.success ? await findMarket(id.output) : null;
  const market = news === "missing" ? undefined : news?.markets[0];
  if (!market) return { title: "Market", description: ABOUT, robots };
  const { source, chances } = market;
  const span = likelySpan(chances, 0.5);
  const range = `${spanLabel(source, chances.length, span)} ${unitOf(source)}`;
  const description =
    market.status === "open"
      ? `Likely result: ${range}, with a chance of ${formatChance(chanceOfSpan(chances, span))}. ${ABOUT}`
      : ABOUT;
  return { title: titleWithoutTime(market), description, robots };
}

export default function MarketPage({ params }: PageProps<"/markets/[id]">) {
  return (
    <Suspense fallback={<MarketSkeleton />}>
      <MarketFromAddress params={params} />
    </Suspense>
  );
}

async function MarketFromAddress({ params }: Pick<PageProps<"/markets/[id]">, "params">) {
  const id = v.safeParse(idSchema, (await params).id);
  if (!id.success) notFound();
  const news = await findMarket(id.output);
  if (news === "missing") notFound();
  return (
    <KnownMarketsProvider news={news} skeleton={<MarketSkeleton />}>
      <MarketView key={id.output} id={id.output} />
    </KnownMarketsProvider>
  );
}
