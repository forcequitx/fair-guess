import type { Metadata } from "next";
import { Suspense } from "react";

import { PortfolioSkeleton } from "@/components/position/PortfolioSkeleton";
import { PortfolioView } from "@/components/position/PortfolioView";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "The positions, created markets and payouts of the connected wallet.",
  robots: { index: false },
};

export default function PositionsPage() {
  return (
    <>
      <h1 className="visually-hidden">Portfolio</h1>
      <Suspense fallback={<PortfolioSkeleton />}>
        <PortfolioView />
      </Suspense>
    </>
  );
}
