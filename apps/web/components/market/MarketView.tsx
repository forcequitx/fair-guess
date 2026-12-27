"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";

import { MarketBody } from "@/components/market/MarketBody";
import { ProblemPage } from "@/components/site/ProblemPage";
import { Button } from "@/components/ui/Button";
import { useKnownMarkets } from "@/lib/use-known-markets";

/** One market, or what stands in its place when the server could not read it. */
export function MarketView({ id }: { id: number }) {
  const router = useRouter();
  const market = useKnownMarkets().markets.get(id);
  if (market) return <MarketBody market={market} />;
  return (
    <ProblemPage
      icon={<WarningCircleIcon size={28} aria-hidden />}
      title="Market not available"
      text="The market could not be loaded"
      action={
        <Button variant="secondary" onClick={() => router.refresh()}>
          Try again
        </Button>
      }
    />
  );
}
