import { ClockIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import type { Market } from "@fair-guess/kit/market";

import { ForecastPreview } from "@/components/chart/ForecastPreview";
import { AssetIcon } from "@/components/market/AssetIcon";
import { ClosingTime } from "@/components/market/ClosingTime";
import { NewTag } from "@/components/market/NewTag";
import { formatChance, formatShortMoney } from "@/lib/format";
import { marketTitle, partText, spanLabel } from "@/lib/market-text";
import { isOurs } from "@/lib/our-markets";
import { chanceOfSpan, likelySpan } from "@/lib/range-choice";

import styles from "./MarketCard.module.css";

/** The coloured ranges have at least this chance together. */
const LIKELY = 0.5;

/** One market with its forecast. A finished one shows the range that won. */
export function MarketCard({ market }: { market: Market }) {
  const { id, source, chances, status, volume, result } = market;
  const isSettled = status === "settled";
  const span = isSettled ? { first: result, last: result } : likelySpan(chances, LIKELY);
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <AssetIcon source={source} />
        <h3 className={styles.title}>
          <Link href={`/markets/${id}`}>{marketTitle(market)}</Link>
        </h3>
        <NewTag market={market} />
      </div>
      <ForecastPreview chances={chances} span={span} />
      <p className={styles.range}>
        <span>{status === "refunded" ? "Refunded" : spanLabel(source, chances.length, span)}</span>
        {status === "open" && <b>{formatChance(chanceOfSpan(chances, span))}</b>}
        {isSettled && <b className={styles.result}>Result</b>}
      </p>
      <p className={styles.foot}>
        <span>
          {partText(market)} · {isOurs(market) ? `${formatShortMoney(volume)} Vol.` : "Community"}
        </span>
        <span className={styles.time}>
          <ClockIcon size={14} aria-hidden />
          <ClosingTime market={market} />
        </span>
      </p>
    </article>
  );
}
