"use client";

import { AmountText } from "@/components/position/AmountText";
import { ProfitLine } from "@/components/position/ProfitLine";
import { formatChange } from "@/lib/format";
import type { ProfitPoint } from "@/lib/profit";
import type { OwnAmount } from "@/lib/stellar/use-own-worth";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./PortfolioCard.module.css";

const PERIODS = ["all", "1m", "1w", "1d"] as const;
const DAY = 24 * 60 * 60;
const LENGTHS = { all: Infinity, "1m": 30 * DAY, "1w": 7 * DAY, "1d": DAY };

type Props = {
  /** Over all positions, open and finished, and the pools that came back. */
  profit: OwnAmount;
  points: readonly ProfitPoint[];
  now: number;
};

/** What the wallet gained or lost, as a number and over time. */
export function ProfitCard({ profit, points, now }: Props) {
  const [period, choosePeriod] = useUrlChoice("period", PERIODS);
  const from = now - LENGTHS[period];
  const before = points.findLast(({ time }) => time < from)?.profit ?? 0;
  const inPeriod = points.filter(({ time }) => time >= from);
  const shown = period === "all" ? inPeriod : [{ time: from, profit: before }, ...inPeriod];
  const change = period === "all" || typeof profit !== "number" ? profit : profit - before;

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.name}>Profit/Loss</h2>
          <p className={styles.total}>
            <AmountText amount={change} format={formatChange} />
          </p>
        </div>
        <div className={styles.periods} role="group" aria-label="Period of the profit or loss">
          {PERIODS.toReversed().map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === period}
              onClick={() => choosePeriod(option)}
            >
              {option.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <ProfitLine points={shown} />
    </section>
  );
}
