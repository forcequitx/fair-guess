import { MarketCardSkeleton } from "@/components/market/MarketCardSkeleton";
import { Loading } from "@/components/ui/Loading";

import styles from "./MarketGrid.module.css";

const CARDS = 12;

/** A page of market cards that is still loading. */
export function MarketGridSkeleton() {
  return (
    <Loading what="the markets">
      <div className={styles.grid}>
        {Array.from({ length: CARDS }, (_, i) => (
          <MarketCardSkeleton key={i} />
        ))}
      </div>
    </Loading>
  );
}
