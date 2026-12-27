import type { Route } from "next";
import Link from "next/link";

import { type Market, type Position, stageOf } from "@fair-guess/kit/market";
import { toNumber } from "@fair-guess/kit/units";

import { AssetIcon } from "@/components/market/AssetIcon";
import { StageMark } from "@/components/market/StageMark";
import { ClaimButton } from "@/components/position/ClaimButton";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { formatCents, formatChange, formatMoney, formatNumber } from "@/lib/format";
import { marketTitle, spanLabel } from "@/lib/market-text";
import { dueOf, holdingsOf, profitOf, worthOf } from "@/lib/position";
import { chanceOfSpan } from "@/lib/range-choice";

import styles from "./PositionTable.module.css";

const NOTHING = "–";

type Props = {
  market: Market;
  position: Position;
  /** Unix seconds. */
  now: number;
};

/** One position of the connected wallet, with what it cost, what it is worth and what it can win. */
export function PositionRow({ market, position, now }: Props) {
  const { id, source, chances, status } = market;
  const stage = stageOf(market, now);
  const own = { market, position };
  const spent = toNumber(position.cost);
  const holdings = holdingsOf(position.shares);
  const [first, second] = holdings;
  /** One price describes a position only when it holds the same number of shares of one range. */
  const single = first && !second ? first : null;
  const isPaid = position.status === "paid";
  const isDue = status !== "open" && !isPaid && dueOf(market, position) > 0n;
  const change = profitOf(own, now);
  const value = isPaid ? toNumber(position.payout) : worthOf(own, now);
  const atMost = Math.max(...position.shares) + Math.max(0, -spent);

  return (
    <li className={`${styles.row} ${styles.positions}`}>
      <div className={styles.market}>
        <AssetIcon source={source} />
        <div>
          <h3 className={styles.title}>
            <Link href={`/markets/${id}`}>{marketTitle(market)}</Link>
          </h3>
          <p className={styles.facts}>
            {stage !== "open" && <StageMark stage={stage} />}
            {single && <span className={styles.chip}>{spanLabel(source, chances.length, single)}</span>}
            {single && <span>{formatNumber(single.shares, 1)} shares</span>}
            {second && <span className={styles.chip}>{holdings.length} ranges</span>}
          </p>
        </div>
      </div>
      <span className={styles.wide}>
        {single && spent > 0 ? (
          <>
            <span className={styles.muted}>{formatCents(spent / single.shares)} →</span>{" "}
            {status === "open" ? formatCents(chanceOfSpan(chances, single)) : NOTHING}
          </>
        ) : (
          NOTHING
        )}
      </span>
      <span className={`${styles.wide} ${styles.muted}`}>{formatMoney(Math.max(0, spent))}</span>
      <span className={`${styles.wide} ${styles.muted}`}>
        {status === "open" ? formatMoney(atMost) : NOTHING}
      </span>
      <p className={styles.value}>
        <b>{formatMoney(value)}</b>
        <span className={change < 0 ? styles.loss : styles.gain}>
          {formatChange(change)}
          {spent > 0 && ` (${formatNumber(Math.abs(change / spent) * 100, 1)}%)`}
        </span>
      </p>
      {isDue || isPaid ? (
        <ClaimButton marketId={id} isInRow isPaid={isPaid} />
      ) : (
        <div className={styles.action}>
          {stage === "open" && first && (
            <ButtonLink href={`/markets/${id}?action=sell&from=${first.first}&to=${first.last}` as Route}>
              Sell
            </ButtonLink>
          )}
        </div>
      )}
    </li>
  );
}
