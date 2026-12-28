import { ForecastChartSkeleton } from "@/components/chart/ForecastChartSkeleton";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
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
        <ForecastWithFacts
          facts={[
            { name: "Range", value: <Bone width="11ch" /> },
            { name: "Chance", value: <Bone width="3ch" /> },
          ]}
          action={<Bone width="100%" height="var(--control-height)" />}
          foot={[<Bone key="volume" width="8ch" />, <Bone key="closing" width="8ch" />]}
        >
          <ForecastChartSkeleton fillsHeight />
        </ForecastWithFacts>
      </div>
    </Loading>
  );
}
