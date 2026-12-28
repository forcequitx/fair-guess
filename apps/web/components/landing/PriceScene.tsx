"use client";

import type { Route } from "next";
import { useState } from "react";

import type { Market } from "@fair-guess/kit/market";
import { buy, mostToSpend, situationOf } from "@fair-guess/kit/trade";

import { ArrowLink } from "@/components/landing/ArrowLink";
import { ForecastColumns } from "@/components/landing/ForecastColumns";
import { Slider } from "@/components/landing/Slider";
import { formatCents, formatNumber, formatWholeMoney } from "@/lib/format";
import { marketTitle, spanLabel, unitOf } from "@/lib/market-text";
import { rangesOf, spanAround } from "@/lib/range-choice";

import styles from "./PriceScene.module.css";

const AMOUNTS = { least: 10, most: 500, step: 10, start: 50 };
/** How many columns a range can cover here. The market page has no such limit. */
const WIDEST = 9;

type Props = { market: Market; startWidth: number; time: number };

/** What an amount buys of a range, worked out from the live pool. Nothing is sent. */
export function PriceScene({ market, startWidth, time }: Props) {
  const [width, setWidth] = useState(startWidth);
  const [amount, setAmount] = useState(AMOUNTS.start);
  const { id, source, chances } = market;
  const span = spanAround(chances, width);
  const ranges = rangesOf(span);
  const situation = situationOf(market, null, time);
  const affordable = Math.floor(mostToSpend(situation, ranges) / AMOUNTS.step) * AMOUNTS.step;
  const most = Math.max(AMOUNTS.least, Math.min(AMOUNTS.most, affordable));
  const dollars = Math.min(amount, most);
  const { shares, cost } = buy(situation, ranges, dollars);
  const bought = shares[span.first] ?? 0;

  return (
    <div className={styles.scene}>
      <div className={styles.head}>
        <h2>{marketTitle(market)}</h2>
        <p>
          {spanLabel(source, chances.length, span)} {unitOf(source)}
        </p>
      </div>
      <ForecastColumns chances={chances} chosen={span} className={styles.forecast} />
      <p className={styles.price}>{formatCents(cost / bought)}</p>
      <div className={styles.trade}>
        <div className={styles.sliders}>
          <Slider
            label="Range"
            text={spanLabel(source, chances.length, span)}
            min={1}
            max={Math.min(WIDEST, chances.length - 1)}
            step={1}
            value={width}
            onChange={setWidth}
          />
          <Slider
            label="Amount"
            text={formatWholeMoney(dollars)}
            min={AMOUNTS.least}
            max={most}
            step={AMOUNTS.step}
            value={dollars}
            onChange={setAmount}
          />
        </div>
        <p>
          {formatWholeMoney(dollars)} buys {formatNumber(bought, 0)} shares. A result in this range pays{" "}
          {formatWholeMoney(bought)}, and any other result pays nothing.
        </p>
        <ArrowLink href={`/markets/${id}?from=${span.first}&to=${span.last}` as Route}>
          Trade this range
        </ArrowLink>
      </div>
    </div>
  );
}
