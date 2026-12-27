import { Bone } from "@/components/ui/Bone";
import { LOADING_HEIGHTS } from "@/lib/loading-shape";

import listStyles from "./OutcomeList.module.css";
import styles from "./OutcomeRow.module.css";

/** The list opens at the likeliest range, so its rows are those around the top of the hill. */
const MIDDLE = Math.floor(LOADING_HEIGHTS.length / 2);
const SHOWN = LOADING_HEIGHTS.slice(MIDDLE - 3, MIDDLE + 4);

/** The ranges of a market with their chances, while they are loading. */
export function OutcomeListSkeleton() {
  return (
    <section>
      <div className={listStyles.names}>
        <span>Range</span>
        <span>Chance</span>
      </div>
      <div className={listStyles.list} style={{ overflow: "hidden" }}>
        {SHOWN.map((height, i) => (
          <div key={i} className={styles.row}>
            <div>
              <p className={styles.name}>
                <Bone width="12ch" />
              </p>
              <p className={styles.note}>
                <Bone width="8ch" />
              </p>
            </div>
            <div className={styles.chance}>
              <span className={styles.bar}>
                <Bone width={`${height}%`} height="100%" />
              </span>
              <b>
                <Bone width="3ch" />
              </b>
            </div>
            <Bone width="100%" height="44px" />
          </div>
        ))}
      </div>
    </section>
  );
}
