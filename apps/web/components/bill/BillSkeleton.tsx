"use client";

import { BillForm } from "@/components/bill/BillForm";
import { BillFrame } from "@/components/bill/BillFrame";
import { PayoutNotice } from "@/components/bill/PayoutNotice";
import { ForecastChartSkeleton } from "@/components/chart/ForecastChartSkeleton";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
import { MarketCardSkeleton } from "@/components/market/MarketCardSkeleton";
import { Bone } from "@/components/ui/Bone";
import { Facts } from "@/components/ui/Facts";
import { Loading } from "@/components/ui/Loading";
import { billQuestion, EXAMPLE_BILL } from "@/lib/bill-form";

import costStyles from "./BillCosts.module.css";
import styles from "./BillOffer.module.css";

const CARDS = 8;

/** The page for one bill with the example filled in, while the markets are loading. */
export function BillSkeleton() {
  const ticket = (
    <>
      <BillForm bill={EXAMPLE_BILL} dateText="" onChange={() => {}} />
      <div className={styles.order}>
        <Facts
          facts={["Shares", "Fee, 1%", "Total"].map((name) => ({ name, value: <Bone width="7ch" /> }))}
        />
        <Bone width="100%" height="50px" />
      </div>
    </>
  );
  return (
    <Loading what="the markets">
      <BillFrame currency={EXAMPLE_BILL.currency} title={billQuestion(EXAMPLE_BILL, null)} ticket={ticket}>
        <ForecastWithFacts
          facts={[
            {
              name: "The bill costs at most",
              value: <Bone width="6ch" />,
              note: (
                <>
                  <Bone width="25ch" /> <Bone width="11ch" />
                </>
              ),
            },
            {
              name: "At most without protection",
              value: <Bone width="6ch" />,
              note: <Bone width="21ch" />,
            },
            { name: "Protection pays", value: <Bone width="9ch" />, note: <Bone width="12ch" /> },
          ]}
          foot={[<Bone key="volume" width="8ch" />, <Bone key="closing" width="8ch" />]}
        >
          <ForecastChartSkeleton fillsHeight />
        </ForecastWithFacts>
      </BillFrame>
      <div className={styles.notices}>
        <PayoutNotice />
      </div>
      <section>
        <h2 className={costStyles.title}>Cost at each rate</h2>
        <div className={costStyles.grid}>
          {Array.from({ length: CARDS }, (_, i) => (
            <MarketCardSkeleton key={i} />
          ))}
        </div>
      </section>
    </Loading>
  );
}
