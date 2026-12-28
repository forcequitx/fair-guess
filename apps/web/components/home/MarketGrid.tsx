import { ChartLineIcon, MagnifyingGlassIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { useDeferredValue } from "react";

import type { Market } from "@fair-guess/kit/market";

import { MarketGridSkeleton } from "@/components/home/MarketGridSkeleton";
import { MarketCard } from "@/components/market/MarketCard";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Placeholder } from "@/components/ui/Placeholder";

import styles from "./MarketGrid.module.css";

/** Fills the first screen. A slow phone needs about half a second to draw all cards. */
const FIRST_CARDS = 12;

type Props = {
  /** `null` until the first answer. */
  markets: readonly Market[] | null;
  hasFailed: boolean;
  onRetry: () => void;
  isSearch: boolean;
  /** Set where a market that the visitor creates would appear. */
  canCreate?: boolean;
};

export function MarketGrid({ markets, hasFailed, onRetry, isSearch, canCreate = false }: Props) {
  /** The first cards appear at once, and the others right after them, without blocking the page. */
  const shown = useDeferredValue(markets, markets?.slice(0, FIRST_CARDS) ?? null);

  if (!shown && !hasFailed) return <MarketGridSkeleton />;
  if (!shown) {
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<WarningCircleIcon size={28} aria-hidden />}
          text="The markets could not be loaded"
          action={
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      </div>
    );
  }
  if (shown.length === 0) {
    const Icon = isSearch ? MagnifyingGlassIcon : ChartLineIcon;
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<Icon size={28} aria-hidden />}
          text={isSearch ? "No market matches this search" : "No markets here yet"}
          action={
            canCreate &&
            !isSearch && (
              <ButtonLink href="/create" variant="secondary">
                Create a market
              </ButtonLink>
            )
          }
        />
      </div>
    );
  }
  return (
    <ul className={styles.grid}>
      {shown.map((market) => (
        <li key={market.id}>
          <MarketCard market={market} />
        </li>
      ))}
    </ul>
  );
}
