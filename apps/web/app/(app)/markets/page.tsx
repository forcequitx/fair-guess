import { Suspense } from "react";

import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { HomeView } from "@/components/home/HomeView";
import { KnownMarketsProvider } from "@/components/market/KnownMarketsProvider";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE } from "@/lib/site";
import { findMarkets } from "@/queries/markets";

export const metadata = pageMetadata({ path: "/markets", title: "Markets", description: SITE.summary });

export default function MarketsPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <OpenMarkets />
    </Suspense>
  );
}

async function OpenMarkets() {
  return (
    <KnownMarketsProvider news={await findMarkets()} skeleton={<HomeSkeleton />}>
      <HomeView />
    </KnownMarketsProvider>
  );
}
