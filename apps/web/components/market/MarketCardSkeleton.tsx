import previewStyles from "@/components/chart/ForecastPreview.module.css";
import { Bone } from "@/components/ui/Bone";
import { LOADING_HEIGHTS } from "@/lib/loading-shape";

import styles from "./MarketCard.module.css";

/** One market card that is still loading. */
export function MarketCardSkeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <Bone width="38px" height="38px" />
        <p className={styles.title}>
          <Bone width="22ch" />
        </p>
      </div>
      <div className={previewStyles.columns}>
        {LOADING_HEIGHTS.map((height, i) => (
          <Bone key={i} width="auto" height={`${height}%`} />
        ))}
      </div>
      <p className={styles.range}>
        <Bone width="13ch" />
        <Bone width="4ch" />
      </p>
      <p className={styles.foot}>
        <Bone width="14ch" />
        <Bone width="8ch" />
      </p>
    </div>
  );
}
