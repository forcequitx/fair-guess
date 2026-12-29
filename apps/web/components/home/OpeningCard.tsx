import { ClockIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import type { PriceSource } from "@fair-guess/kit/market";
import type { NextOpening } from "@fair-guess/kit/opening";

import { AssetIcon } from "@/components/market/AssetIcon";
import { formatClock, formatShortDay, formatTime, formatTimeLeft } from "@/lib/format";
import { assetName, partText } from "@/lib/market-text";

import styles from "./OpeningCard.module.css";

type Props = { opening: NextOpening; source: PriceSource; now: number };

/** A market that does not exist yet. It has no forecast, because that depends on the price at its opening. */
export function OpeningCard({ opening, source, now }: Props) {
  const { last, opensAt } = opening;
  const isTrading = now < last.trading_ends_at;
  const isToday = formatShortDay(opensAt) === formatShortDay(now);
  return (
    <article className={styles.card}>
      <AssetIcon source={source} />
      <div>
        <h3>{assetName(source.asset)}</h3>
        <p className={styles.length}>{partText(last)}</p>
      </div>
      <div className={styles.time}>
        <p>{isToday ? formatClock(opensAt) : formatTime(opensAt)}</p>
        <p className={styles.left}>
          <ClockIcon size={14} aria-hidden />
          {now < opensAt ? `in ${formatTimeLeft(opensAt - now)}` : isTrading ? "Opening now" : "Late"}
        </p>
      </div>
      <Link className={styles.current} href={`/markets/${last.id}`}>
        {isTrading ? "Trade the current market" : "See the last market"}
      </Link>
    </article>
  );
}
