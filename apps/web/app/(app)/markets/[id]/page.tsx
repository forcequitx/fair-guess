import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import * as v from "valibot";

import { KnownMarketsProvider } from "@/components/market/KnownMarketsProvider";
import { MarketSkeleton } from "@/components/market/MarketSkeleton";
import { MarketView } from "@/components/market/MarketView";
import { findMarket } from "@/queries/markets";

/** Most markets live for a few minutes, so search engines have no use for them. */
export const metadata: Metadata = {
  title: "Market",
  description: "A live market on one future number on Stellar testnet.",
  robots: { index: false },
};

/** The contract numbers its markets from 1. */
const idSchema = v.pipe(v.string(), v.regex(/^[1-9]\d{0,8}$/), v.transform(Number));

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
