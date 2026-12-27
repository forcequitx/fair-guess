import { Bone } from "@/components/ui/Bone";
import { Button } from "@/components/ui/Button";
import { Loading } from "@/components/ui/Loading";

import styles from "./PositionTable.module.css";

const TITLE_WIDTHS = ["24ch", "28ch", "21ch", "26ch"];

/** The rows of the portfolio page while they are loading. */
export function PositionListSkeleton() {
  return (
    <Loading what="the positions">
      <div className={styles.table}>
        <div className={`${styles.names} ${styles.positions}`}>
          <span>Market</span>
          <span>Avg → Now</span>
          <span>Traded</span>
          <span>To win</span>
          <span>Value</span>
        </div>
        {TITLE_WIDTHS.map((width) => (
          <div key={width} className={`${styles.row} ${styles.positions}`}>
            <div className={styles.market}>
              <Bone width="38px" height="38px" />
              <div>
                <p className={styles.title}>
                  <Bone width={width} />
                </p>
                <p className={styles.facts}>
                  <Bone width="16ch" />
                </p>
              </div>
            </div>
            <span className={styles.wide}>
              <Bone width="10ch" />
            </span>
            <span className={styles.wide}>
              <Bone width="6ch" />
            </span>
            <span className={styles.wide}>
              <Bone width="6ch" />
            </span>
            <p className={styles.value}>
              <b>
                <Bone width="6ch" />
              </b>
              <span>
                <Bone width="11ch" />
              </span>
            </p>
            <div className={styles.action}>
              <Button disabled>
                <Bone width="4ch" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}
