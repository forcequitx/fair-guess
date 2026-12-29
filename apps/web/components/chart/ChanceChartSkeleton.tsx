import { Bone } from "@/components/ui/Bone";

import styles from "./ChanceChart.module.css";

/** The chances over time while the trades of the market are loading. */
export function ChanceChartSkeleton() {
  return (
    <div className={styles.chart}>
      <Bone width="100%" height="100%" />
    </div>
  );
}
