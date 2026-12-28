import { Bone } from "@/components/ui/Bone";
import { LOADING_HEIGHTS } from "@/lib/loading-shape";

import styles from "./ForecastChart.module.css";

const AXIS_PLACES = [10, 30, 50, 70, 90];

/** A large forecast that is still loading. */
export function ForecastChartSkeleton({ fillsHeight = false }: { fillsHeight?: boolean }) {
  return (
    <div className={`${styles.chart} ${fillsHeight ? styles.fills : ""}`}>
      <div className={styles.columns}>
        {LOADING_HEIGHTS.map((height, i) => (
          <span key={i}>
            <Bone width="100%" height={`${height}%`} />
          </span>
        ))}
      </div>
      <div className={styles.track} />
      <div className={styles.axis}>
        {AXIS_PLACES.map((place) => (
          <span key={place} style={{ left: `${place}%` }}>
            <Bone width="4ch" />
          </span>
        ))}
      </div>
    </div>
  );
}
