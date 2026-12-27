import { ForecastChartSkeleton } from "@/components/chart/ForecastChartSkeleton";
import { OutcomeListSkeleton } from "@/components/market/OutcomeListSkeleton";
import { TicketSkeleton } from "@/components/trade/TicketSkeleton";
import { Bone } from "@/components/ui/Bone";
import { Loading } from "@/components/ui/Loading";
import tabStyles from "@/components/ui/Tabs.module.css";

import panelStyles from "./ForecastPanel.module.css";
import counterStyles from "./MarketCounter.module.css";
import headingStyles from "./MarketHeading.module.css";
import rulesStyles from "./MarketRules.module.css";
import styles from "./MarketView.module.css";

const TILES = ["Days", "Hrs", "Min", "Sec"];
const CHOICE_WIDTHS = ["92px", "93px", "88px", "89px"];
const LINE_WIDTHS = ["100%", "94%", "97%", "38%"];

/** The page of a market while it is loading, in the shape of one that is open. */
export function MarketSkeleton() {
  return (
    <Loading what="the market">
      <div className={styles.parts}>
        <div className={styles.main}>
          <div className={headingStyles.heading}>
            <Bone width="56px" height="56px" />
            <div>
              <p className={headingStyles.path}>
                <Bone width="9ch" />
                <Bone width="48px" height="22px" />
              </p>
              <h1>
                <Bone width="14ch" /> <Bone width="7ch" />
              </h1>
            </div>
          </div>
          <div className={counterStyles.counter}>
            <div>
              <p className={counterStyles.name}>
                <Bone width="12ch" />
              </p>
              <p className={counterStyles.number}>
                <b>
                  <Bone width="6ch" />
                </b>
              </p>
            </div>
            <div className={counterStyles.time}>
              <p className={counterStyles.name}>Trading ends in</p>
              <dl className={counterStyles.tiles}>
                {TILES.map((name) => (
                  <div key={name}>
                    <dd>
                      <Bone width="2ch" />
                    </dd>
                    <dt>{name}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div className={panelStyles.panel}>
            <div className={panelStyles.head}>
              <p className={panelStyles.chosen}>
                <span>Chosen range</span>
                <b>
                  <Bone width="10ch" />
                </b>
              </p>
              <p className={panelStyles.chosen}>
                <span>Chance</span>
                <b>
                  <Bone width="3ch" />
                </b>
              </p>
            </div>
            <ForecastChartSkeleton />
            <div className={panelStyles.choices}>
              {CHOICE_WIDTHS.map((width) => (
                <Bone key={width} width={width} height="34px" isRound />
              ))}
            </div>
            <div className={panelStyles.foot}>
              <p className={panelStyles.facts}>
                <Bone width="24ch" />
              </p>
              <Bone width="176px" height="42px" />
            </div>
          </div>
        </div>
        <div className={styles.aside}>
          <TicketSkeleton />
        </div>
        <div className={styles.rest}>
          <OutcomeListSkeleton />
          <div className={styles.info}>
            <div className={tabStyles.tabs}>
              <button type="button" className={tabStyles.tab}>
                Rules
              </button>
              <button type="button" className={tabStyles.tab}>
                Activity
              </button>
            </div>
            <div className={rulesStyles.rules}>
              <p style={{ width: "100%" }}>
                {LINE_WIDTHS.map((width) => (
                  <Bone key={width} width={width} />
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Loading>
  );
}
