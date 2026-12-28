import { Suspense } from "react";

import { CreateSkeleton } from "@/components/create/CreateSkeleton";
import { MarketCreator } from "@/components/create/MarketCreator";
import { KnownMarketsProvider } from "@/components/market/KnownMarketsProvider";
import { pageMetadata } from "@/lib/page-metadata";
import { findMarkets } from "@/queries/markets";

export const metadata = pageMetadata({
  path: "/create",
  title: "Create a market",
  description:
    "A new market on the price of a coin or a currency, with a pool of test USDC and a result within 90 days.",
});

export default function CreatePage() {
  return (
    <Suspense fallback={<CreateSkeleton />}>
      <Creator />
    </Suspense>
  );
}

async function Creator() {
  return (
    <KnownMarketsProvider news={await findMarkets()} skeleton={<CreateSkeleton />}>
      <MarketCreator />
    </KnownMarketsProvider>
  );
}
