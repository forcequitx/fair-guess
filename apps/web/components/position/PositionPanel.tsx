"use client";

import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { useId, useState } from "react";

import { type Market, type Position, stageOf } from "@fair-guess/kit/market";
import { situationOf } from "@fair-guess/kit/trade";

import { ClaimButton } from "@/components/position/ClaimButton";
import { Button } from "@/components/ui/Button";
import { formatChange, formatMoney, formatNumber } from "@/lib/format";
import { type Span, spanLabel } from "@/lib/market-text";
import { dueOf, type Holding, holdingsOf, valueOf } from "@/lib/position";
import { moneyOf } from "@/lib/position-money";

import styles from "./PositionPanel.module.css";

type Props = {
  market: Market;
  position: Position;
  now: number;
  /** `null` once trading has stopped. */
  onSell: ((span: Span) => void) | null;
};

/** What the connected wallet holds in one market: a strip that unfolds into every range and number. */
export function PositionPanel({ market, position, now, onSell }: Props) {
  const { source, chances, result } = market;
  const stage = stageOf(market, now);
  const isFinished = stage === "settled" || stage === "refunded";
  const isDue = isFinished && position.status !== "paid" && dueOf(market, position) > 0n;
  const situation = situationOf(market, position, now);
  const holdings = holdingsOf(position.shares);
  const single = holdings.length === 1 ? holdings[0] : undefined;
  const { main, change, rest } = moneyOf(market, position, now);
  /** Several ranges have their Sell buttons in the fold, so it is open for them until the visitor decides. */
  const [choice, setChoice] = useState<boolean | null>(null);
  const isOpen = choice ?? holdings.length > 1;
  const foldId = useId();

  const labelOf = (holding: Holding) => spanLabel(source, chances.length, holding);
  const sharesOf = (holding: Holding) => `${formatNumber(holding.shares, 2)} shares`;

  function stateOf(holding: Holding): string {
    if (!isFinished) return `Worth ${formatMoney(valueOf(situation, [holding]))}`;
    return stage === "settled" && holding.first <= result && result <= holding.last ? "Won" : "Ended";
  }

  function summarize(): string {
    if (!single) return holdings.length === 0 ? "No shares" : `${holdings.length} ranges`;
    const parts = [labelOf(single), sharesOf(single), ...(isFinished ? [stateOf(single)] : [])];
    return parts.join(" · ");
  }

  function renderSell(holding: Holding) {
    return (
      onSell && (
        <Button aria-label={`Sell ${labelOf(holding)}`} onClick={() => onSell(holding)}>
          Sell
        </Button>
      )
    );
  }

  return (
    <section className={styles.panel}>
      <div className={styles.bar}>
        <h2 className={styles.title}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={isOpen}
            aria-controls={foldId}
            onClick={() => setChoice(!isOpen)}
          >
            <CaretDownIcon size={16} className={styles.caret} aria-hidden />
            Position
            <span className={styles.summary}>{summarize()}</span>
          </button>
        </h2>
        <p className={styles.main}>
          {change === null ? (
            <small>{main.name}</small>
          ) : (
            <>
              <small className={change < 0 ? styles.loss : styles.gain}>{formatChange(change)}</small>
              <span className="visually-hidden">{main.name}</span>
            </>
          )}
          {main.value}
        </p>
        {single && renderSell(single)}
        {isDue && <ClaimButton marketId={market.id} />}
      </div>
      <div id={foldId} className={`${styles.fold} ${isOpen ? styles.open : ""}`}>
        <div>
          {rest.length > 0 && (
            <dl className={styles.money}>
              {rest.map(({ name, value }) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {holdings.length > 0 && (
            <ul
              className={`slim-scroll ${styles.list} ${single && rest.length > 0 ? styles.inBar : ""}`}
              tabIndex={onSell || single ? undefined : 0}
            >
              {holdings.map((holding) => (
                <li key={holding.first} className={styles.row}>
                  <span className={styles.name}>{labelOf(holding)}</span>
                  <span className={styles.shares}>{sharesOf(holding)}</span>
                  <span>{stateOf(holding)}</span>
                  {!single && renderSell(holding)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
