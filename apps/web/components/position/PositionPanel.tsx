import { type Market, type Position, stageOf } from "@fair-guess/kit/market";
import { situationOf } from "@fair-guess/kit/trade";
import { toNumber } from "@fair-guess/kit/units";

import { ClaimButton } from "@/components/position/ClaimButton";
import { PositionMoney } from "@/components/position/PositionMoney";
import { Button } from "@/components/ui/Button";
import { formatMoney, formatNumber } from "@/lib/format";
import { type Span, spanLabel } from "@/lib/market-text";
import { dueOf, holdingsOf, valueOf } from "@/lib/position";

import styles from "./PositionPanel.module.css";

type Props = {
  market: Market;
  position: Position;
  now: number;
  /** `null` once trading has stopped. */
  onSell: ((span: Span) => void) | null;
};

/** What the connected wallet holds in one market. */
export function PositionPanel({ market, position, now, onSell }: Props) {
  const { source, chances } = market;
  const stage = stageOf(market, now);
  const isFinished = stage === "settled" || stage === "refunded";
  const situation = situationOf(market, position, now);
  const holdings = holdingsOf(position.shares);

  return (
    <section className={styles.panel}>
      <h2>Position</h2>
      <PositionMoney market={market} position={position} now={now} />
      {holdings.length > 0 && (
        <ul className={`slim-scroll ${styles.list}`} tabIndex={onSell ? undefined : 0}>
          {holdings.map((holding) => (
            <li key={holding.first} className={styles.row}>
              <span className={styles.name}>{spanLabel(source, chances.length, holding)}</span>
              <span>{formatNumber(holding.shares, 2)} shares</span>
              <span className={styles.value}>
                {isFinished
                  ? `${holding.first <= market.result && market.result <= holding.last && stage === "settled" ? "Won" : "Ended"}`
                  : `Worth ${formatMoney(valueOf(situation, [holding]))}`}
              </span>
              {onSell && (
                <Button variant="secondary" onClick={() => onSell(holding)}>
                  Sell
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {isFinished && position.status !== "paid" && toNumber(dueOf(market, position)) > 0 && (
        <ClaimButton marketId={market.id} />
      )}
    </section>
  );
}
