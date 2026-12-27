import { Bone } from "@/components/ui/Bone";
import { Loading } from "@/components/ui/Loading";

import styles from "./Activity.module.css";

const WIDTHS = ["30ch", "26ch", "32ch", "28ch"];

/** The latest trades of a market while they are loading. */
export function ActivitySkeleton() {
  return (
    <Loading what="the activity">
      <div>
        {WIDTHS.map((width) => (
          <div key={width} className={styles.row}>
            <span className={styles.what}>
              <Bone width={width} />
            </span>
            <span className={styles.amount}>
              <Bone width="6ch" />
            </span>
            <span className={styles.muted}>
              <Bone width="20ch" />
            </span>
            <span className={styles.link}>
              <Bone width="10ch" />
            </span>
          </div>
        ))}
      </div>
    </Loading>
  );
}
