import type { Span } from "@/lib/market-text";

import styles from "./ForecastPreview.module.css";

/** A small picture of a forecast, with one column for each range. */
export function ForecastPreview({ chances, span }: { chances: readonly number[]; span: Span }) {
  const highest = Math.max(...chances);
  return (
    <div className={styles.columns} aria-hidden>
      {chances.map((chance, i) => (
        <span
          key={i}
          className={i >= span.first && i <= span.last ? styles.isChosen : ""}
          style={{ height: `${(100 * chance) / highest}%` }}
        />
      ))}
    </div>
  );
}
