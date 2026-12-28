"use client";

import { ForecastChartSkeleton } from "@/components/chart/ForecastChartSkeleton";
import factsStyles from "@/components/chart/ForecastWithFacts.module.css";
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
      <CreateForm
        input={FIRST_INPUT}
        resultText=""
        resultProblem={null}
        poolProblem={null}
        onChange={() => {}}
      />
      <div className={styles.order}>
        <Facts
          facts={["Pool", "Trading stops", "Result"].map((name) => ({ name, value: <Bone width="11ch" /> }))}
        />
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
        <div className={factsStyles.parts}>
          <dl className={factsStyles.facts}>
            <div>
              <dt>Price now</dt>
              <dd>
                <Bone width="6ch" />
              </dd>
              <dd className={factsStyles.note}>
                <Bone width="9ch" />
              </dd>
            </div>
            <div>
              <dt>Likely range, 80%</dt>
              <dd>
                <Bone width="14ch" />
              </dd>
              <dd className={factsStyles.note}>
                <Bone width="9ch" />
              </dd>
            </div>
            <div>
              <dt>The pool can lose at most</dt>
              <dd>
                <Bone width="6ch" />
              </dd>
            </div>
          </dl>
          <ForecastChartSkeleton />
        </div>
        <p className={factsStyles.foot}>
          <Bone width="22ch" />
          <Bone width="16ch" />
        </p>
      </CreateFrame>
      <PoolNotice feed={asset.feed} />
    </Loading>
  );
}
