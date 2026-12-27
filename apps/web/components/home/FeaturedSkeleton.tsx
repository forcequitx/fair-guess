import { ForecastChartSkeleton } from "@/components/chart/ForecastChartSkeleton";
import { Bone } from "@/components/ui/Bone";
import { Loading } from "@/components/ui/Loading";

import styles from "./FeaturedMarket.module.css";

/** The large card on top of the markets page while it is loading. */
export function FeaturedSkeleton() {
  return (
    <Loading what="the featured market">
      <div className={styles.card}>
        <div className={styles.head}>
          <Bone width="56px" height="56px" />
          <div>
            <p className={styles.topic}>
              <Bone width="9ch" />
            </p>
            <h2 className={styles.title}>
              <Bone width="14ch" /> <Bone width="7ch" />
            </h2>
          </div>
        </div>
        <div className={styles.parts}>
          <div className={styles.side}>
            <dl className={styles.choice}>
              <div className={styles.what}>
                <dt>Range</dt>
                <dd className={styles.range}>
                  <Bone width="11ch" />
                </dd>
                <dd className={styles.unit}>
                  <Bone width="8ch" />
                </dd>
              </div>
              <div>
                <dt>Chance</dt>
                <dd>
                  <Bone width="3ch" />
                </dd>
              </div>
            </dl>
            <Bone width="100%" height="var(--control-height)" />
          </div>
          <ForecastChartSkeleton />
        </div>
        <p className={styles.foot}>
          <Bone width="8ch" />
          <Bone width="8ch" />
        </p>
      </div>
    </Loading>
  );
}
