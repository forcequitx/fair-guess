import { Suspense } from "react";

import { BillPlanner } from "@/components/bill/BillPlanner";
import { BillSkeleton } from "@/components/bill/BillSkeleton";
import { KnownMarketsProvider } from "@/components/market/KnownMarketsProvider";
import { pageMetadata } from "@/lib/page-metadata";
import { findMarkets } from "@/queries/markets";

export const metadata = pageMetadata({
  path: "/protect",
  title: "Bill protection",
  description:
    "A limit on the dollar cost of a bill in Mexican pesos or Brazilian reais, with a single trade.",
});

export default function ProtectPage() {
  return (
    <Suspense fallback={<BillSkeleton />}>
      <Plan />
    </Suspense>
  );
}

async function Plan() {
  return (
    <KnownMarketsProvider news={await findMarkets()} skeleton={<BillSkeleton />}>
      <BillPlanner />
    </KnownMarketsProvider>
  );
}
