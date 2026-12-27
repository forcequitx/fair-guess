import type { CSSProperties } from "react";

import { formatChance } from "@/lib/format";

import styles from "./ChartLegend.module.css";

/** The names of the lines in a chart, in the order of their colours, with the chance of each now. */
export function ChartLegend({ lines }: { lines: readonly { name: string; chance: number }[] }) {
  return (
    <ul className={styles.legend}>
      {lines.map(({ name, chance }, line) => (
        <li key={name} style={{ "--color": `var(--series-${line + 1})` } as CSSProperties}>
          {name} <b>{formatChance(chance)}</b>
        </li>
      ))}
    </ul>
  );
}
