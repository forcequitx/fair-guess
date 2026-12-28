import { Bone } from "@/components/ui/Bone";
import { Loading } from "@/components/ui/Loading";

import styles from "./PositionTable.module.css";

const TITLE_WIDTHS = ["24ch", "28ch", "21ch", "26ch"];

/** The created markets of the portfolio page while they are loading. Few rows have a button, so none shows
    here. */
export function CreatedMarketListSkeleton() {
  return (
    <Loading what="the markets">
      <div className={styles.table}>
        <div className={`${styles.names} ${styles.created}`}>
          <span>Market</span>
          <span>Volume</span>
          <span>Pool</span>
          <span>Return</span>
        </div>
        {TITLE_WIDTHS.map((width) => (
          <div key={width} className={`${styles.row} ${styles.created}`}>
            <div className={styles.market}>
              <Bone width="38px" height="38px" />
              <div>
                <p className={styles.title}>
                  <Bone width={width} />
                </p>
                <p className={styles.facts}>
                  <Bone width="54px" height="22px" />
                </p>
              </div>
            </div>
            <span className={styles.wide}>
              <Bone width="4ch" />
            </span>
            <span className={styles.wide}>
              <Bone width="7ch" />
            </span>
            <p className={styles.value}>
              <b>
                <Bone width="7ch" />
              </b>
              <span>
                <Bone width="6ch" />
              </span>
            </p>
          </div>
        ))}
      </div>
    </Loading>
  );
}
