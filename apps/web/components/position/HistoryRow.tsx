import {
  ArrowSquareOutIcon,
  HandCoinsIcon,
  MinusCircleIcon,
  PlusCircleIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";

import type { Market } from "@fair-guess/kit/market";
import { toNumber } from "@fair-guess/kit/units";

import { AssetIcon } from "@/components/market/AssetIcon";
import type { HistoryEvent } from "@/lib/api";
import { transactionUrl } from "@/lib/explorer";
import { formatChange, formatNumber, formatTimeLeft } from "@/lib/format";
import { marketTitle, spanLabel } from "@/lib/market-text";

import styles from "./PositionTable.module.css";

const KINDS = {
  bought: { text: "Buy", icon: PlusCircleIcon },
  sold: { text: "Sell", icon: MinusCircleIcon },
  paid: { text: "Payout", icon: HandCoinsIcon },
};

type Props = { market: Market; event: HistoryEvent; now: number };

/** One trade or payout of the connected wallet. */
export function HistoryRow({ market, event, now }: Props) {
  const { source, chances } = market;
  const [order, ...others] = event.orders ?? [];
  const amount = toNumber(event.amount ?? 0n);
  const kind = event.type === "claimed" ? "paid" : amount < 0 ? "sold" : "bought";
  const { text, icon: KindIcon } = KINDS[kind];
  /** Money that came in is positive. A trade is saved with what it cost. */
  const received = kind === "paid" ? amount : -amount;
  return (
    <li className={`${styles.row} ${styles.history}`}>
      <span className={styles.activity}>
        <KindIcon size={18} weight="fill" aria-hidden />
        {text}
      </span>
      <div className={styles.market}>
        <AssetIcon source={source} />
        <div>
          <h3 className={styles.title}>
            <Link href={`/markets/${market.id}`}>{marketTitle(market)}</Link>
          </h3>
          <p className={styles.facts}>
            {order && (
              <span className={styles.chip}>
                {others.length > 0 ? `${others.length + 1} ranges` : spanLabel(source, chances.length, order)}
              </span>
            )}
            {order && others.length === 0 && <span>{formatNumber(Math.abs(order.shares), 1)} shares</span>}
            {!order && <span>{text}</span>}
          </p>
        </div>
      </div>
      <p className={styles.value}>
        <b className={received > 0 ? styles.gain : ""}>{formatChange(received)}</b>
      </p>
      <span className={`${styles.wide} ${styles.muted}`}>{formatTimeLeft(now - event.time)} ago</span>
      <a
        href={transactionUrl(event.hash)}
        target="_blank"
        rel="noreferrer"
        className={styles.wide}
        aria-label="View transaction"
      >
        <ArrowSquareOutIcon size={18} aria-hidden />
      </a>
    </li>
  );
}
