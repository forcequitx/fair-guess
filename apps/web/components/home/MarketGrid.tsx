import { ChartLineIcon, MagnifyingGlassIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useDeferredValue } from "react";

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
  /** The button under the message that the markets could not be loaded. */
  retry: ReactNode;
  isSearch: boolean;
  /** Stands in place of the markets when the search finds none. */
  noMatchText?: string;
  /** Set where a market that the visitor creates would appear. */
  canCreate?: boolean;
  /** Set while only markets that end at a chosen time are listed. */
  onShowAnyTime?: (() => void) | undefined;
};

export function MarketGrid(props: Props) {
  const { markets, hasFailed, retry, isSearch, canCreate = false, onShowAnyTime } = props;
  const { noMatchText = "No market matches this search" } = props;
  /** The first cards appear at once, and the others right after them, without blocking the page. */
  const shown = useDeferredValue(markets, markets?.slice(0, FIRST_CARDS) ?? null);

  if (!shown && !hasFailed) return <MarketGridSkeleton />;
  if (!shown) {
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<WarningCircleIcon size={28} aria-hidden />}
          text="The markets could not be loaded"
          action={retry}
        />
      </div>
    );
  }
  if (shown.length === 0) {
    const Icon = isSearch ? MagnifyingGlassIcon : ChartLineIcon;
    const reason = onShowAnyTime ? "No market ends in this time" : "No markets here yet";
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<Icon size={28} aria-hidden />}
          text={isSearch ? noMatchText : reason}
          action={
            onShowAnyTime ? (
              <Button variant="secondary" onClick={onShowAnyTime}>
                Show any time
              </Button>
            ) : (
              canCreate &&
              !isSearch && (
                <ButtonLink href="/create" variant="secondary">
                  Create a market
                </ButtonLink>
              )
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
