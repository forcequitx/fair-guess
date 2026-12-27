import type { ProfitPoint } from "@/lib/profit";

import styles from "./PortfolioCard.module.css";

/** The line is drawn in a box of this size, which is then stretched over the chart. */
const [WIDTH, HEIGHT] = [1_000, 100];
/** Keeps the scale quiet while the profit is only a few cents. */
const LEAST_REACH = 1;

/** The profit over time around a line for zero. */
export function ProfitLine({ points }: { points: readonly ProfitPoint[] }) {
  const [start, end] = [points.at(0)?.time ?? 0, points.at(-1)?.time ?? 0];
  const reach = Math.max(LEAST_REACH, ...points.map(({ profit }) => Math.abs(profit)));
  const xOf = (time: number) => (end === start ? 0 : ((time - start) / (end - start)) * WIDTH);
  const yOf = (profit: number) => HEIGHT / 2 - (profit / reach) * (HEIGHT / 2);
  /** The value stays the same until the next known moment, so the line has steps. */
  const steps = points.map(
    ({ time, profit }, i) => `${i === 0 ? "M0 " : `H${xOf(time).toFixed(1)}V`}${yOf(profit).toFixed(1)}`,
  );
  const path = `${steps.join("")}H${WIDTH}`;
  return (
    <svg className={styles.chart} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden>
      {points.length > 1 && <path d={`${path}V${HEIGHT / 2}H0Z`} className={styles.area} />}
      <line
        x1="0"
        x2={WIDTH}
        y1={HEIGHT / 2}
        y2={HEIGHT / 2}
        className={styles.zero}
        vectorEffect="non-scaling-stroke"
      />
      {points.length > 1 && <path d={path} className={styles.line} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}
