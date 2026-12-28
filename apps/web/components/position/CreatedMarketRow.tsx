import Link from "next/link";

import { stageOf } from "@fair-guess/kit/market";

import { AssetIcon } from "@/components/market/AssetIcon";
import { StageMark } from "@/components/market/StageMark";
import { CreatedMarketActions } from "@/components/position/CreatedMarketActions";
import type { CreatedMarket } from "@/lib/api";
import { isPoolDue, poolProfitOf, poolReturnOf } from "@/lib/created-market";
import { formatChange, formatMoney, formatShortMoney } from "@/lib/format";
import { marketTitle } from "@/lib/market-text";

import styles from "./PositionTable.module.css";

const NOTHING = "–";

type Props = {
  created: CreatedMarket;
  /** Unix seconds. */
  now: number;
};

/** One market of the connected wallet, with the pool that it put in and what comes back from it. */
export function CreatedMarketRow({ created, now }: Props) {
  const { market, pool_return: poolReturn } = created;
  const { id, source, backing, volume } = market;
  const amount = poolReturnOf(created);
  const change = poolProfitOf(created) ?? 0;

  return (
    <li className={`${styles.row} ${styles.created}`}>
      <div className={styles.market}>
        <AssetIcon source={source} />
        <div>
          <h3 className={styles.title}>
            <Link href={`/markets/${id}`}>{marketTitle(market)}</Link>
          </h3>
          <p className={styles.facts}>
            <StageMark stage={stageOf(market, now)} />
          </p>
        </div>
      </div>
      <span className={`${styles.wide} ${styles.muted}`}>{formatShortMoney(volume)}</span>
      <span className={`${styles.wide} ${styles.muted}`}>{formatMoney(backing)}</span>
      <p className={styles.value}>
        {amount !== null && (
          <>
            <b>{formatMoney(amount)}</b>
            <span className={change < 0 ? styles.loss : styles.gain}>{formatChange(change)}</span>
          </>
        )}
        {/** An empty vault means that the pool came back, even when the indexer missed how much. */}
        {amount === null &&
          (isPoolDue(created) ? <b>Returned</b> : <b className={styles.muted}>{NOTHING}</b>)}
      </p>
      <CreatedMarketActions market={market} isReturned={poolReturn !== null} now={now} />
    </li>
  );
}
