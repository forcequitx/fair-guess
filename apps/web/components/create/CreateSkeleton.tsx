"use client";

import { ForecastChartSkeleton } from "@/components/chart/ForecastChartSkeleton";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
import { CreateForm } from "@/components/create/CreateForm";
import { CreateFrame } from "@/components/create/CreateFrame";
import { PoolNotice } from "@/components/create/PoolNotice";
import { Bone } from "@/components/ui/Bone";
import { Facts } from "@/components/ui/Facts";
import { Loading } from "@/components/ui/Loading";
import { FIRST_INPUT } from "@/lib/create-form";

import styles from "./MarketCreator.module.css";

/** The page with its first choices filled in, while the price is loading. */
export function CreateSkeleton() {
  const { asset } = FIRST_INPUT;
  const ticket = (
    <>
      <div className={styles.fields}>
        <CreateForm
          input={FIRST_INPUT}
          rateOf={() => null}
          resultTime={<Bone width="11ch" />}
          poolProblem={null}
          onChange={() => {}}
        />
      </div>
      <div className={styles.order}>
        <Facts facts={[{ name: "Trading stops", value: <Bone width="11ch" /> }]} />
        <Bone width="100%" height="50px" />
        <p className={styles.terms}>
          <Bone width="26ch" />
        </p>
      </div>
    </>
  );
  return (
    <Loading what="the price">
      <CreateFrame asset={asset} title={null} ticket={ticket}>
        <ForecastWithFacts
          facts={[
            { name: "Price now", value: <Bone width="6ch" /> },
            { name: "Likely range, 80%", value: <Bone width="14ch" /> },
            { name: "The pool can lose at most", value: <Bone width="6ch" /> },
          ]}
        >
          <ForecastChartSkeleton fillsHeight />
        </ForecastWithFacts>
      </CreateFrame>
      <PoolNotice feed={asset.feed} />
    </Loading>
  );
}
