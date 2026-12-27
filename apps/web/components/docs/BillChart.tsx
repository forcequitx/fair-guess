import type { PriceSource } from "@fair-guess/kit/market";

import type { BillRow } from "@/lib/bill-form";
import { formatWholeMoney } from "@/lib/format";
import { formatEdge } from "@/lib/market-text";

import styles from "./BillChart.module.css";

/** The lines are drawn in a box of this size, which is then stretched over the chart. */
const [WIDTH, HEIGHT] = [1_000, 1_000];
/** Empty space above and below the lines, as a share of their height. */
const ROOM = 0.12;
const COST_LABELS = [1, 0.5, 0];
const RATE_LABELS = 4;

const LINES = [
  { name: "Without protection", field: "without", look: styles.without },
  { name: "With protection", field: "with", look: styles.with },
] as const;

/** What a bill costs in dollars at each exchange rate, with and without protection. */
export function BillChart({ source, rows }: { source: PriceSource; rows: readonly BillRow[] }) {
  const costs = rows.flatMap((row) => [row.without, row.with]);
  const room = (Math.max(...costs) - Math.min(...costs)) * ROOM;
  const [low, high] = [Math.min(...costs) - room, Math.max(...costs) + room];
  const heightOf = (cost: number) => (cost - low) / (high - low);
  const last = rows.length - 1;
  const labels = Array.from(
    { length: RATE_LABELS },
    (_, i) => rows[Math.round((i * last) / (RATE_LABELS - 1))],
  );

  const pathOf = (field: "with" | "without") =>
    rows
      .map((row, i) => {
        const x = ((i / last) * WIDTH).toFixed(1);
        const y = ((1 - heightOf(row[field])) * HEIGHT).toFixed(1);
        return `${i === 0 ? "M" : "L"}${x} ${y}`;
      })
      .join("");

  return (
    <figure className={styles.figure} aria-hidden>
      <figcaption className={styles.legend}>
        {LINES.map(({ name, look }) => (
          <span key={name} className={look}>
            {name}
          </span>
        ))}
      </figcaption>
      <div className={styles.plot}>
        {COST_LABELS.map((share) => (
          <div key={share} className={styles.grid} style={{ bottom: `${100 * share}%` }}>
            <span>{formatWholeMoney(low + share * (high - low))}</span>
          </div>
        ))}
        <svg className={styles.lines} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
          {LINES.map(({ field, look }) => (
            <path key={field} d={pathOf(field)} className={look} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
      <div className={styles.rates}>
        {labels.map((row) => row && <span key={row.rate}>{formatEdge(source, row.rate)}</span>)}
      </div>
    </figure>
  );
}
