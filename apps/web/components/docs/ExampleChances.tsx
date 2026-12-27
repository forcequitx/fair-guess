import { EXAMPLE_MARKET, EXAMPLE_SOURCE } from "@/lib/example-market";
import { formatChance } from "@/lib/format";
import { type Span, spanLabel } from "@/lib/market-text";

import styles from "./ExampleChances.module.css";

const { chances } = EXAMPLE_MARKET.pool;
const highest = Math.max(...chances);
const nameOf = (span: Span) => spanLabel(EXAMPLE_SOURCE, chances.length, span);

/** The chance of every range in the example market, with a few of them chosen. */
export function ExampleChances({ span }: { span: Span | null }) {
  const isChosen = (range: number) => span !== null && range >= span.first && range <= span.last;
  const count = chances.length;
  const middle = chances.indexOf(highest);
  return (
    <figure className={styles.figure}>
      <div className={styles.columns} aria-hidden>
        {chances.map((chance, range) => (
          <span
            key={range}
            className={isChosen(range) ? styles.isChosen : ""}
            style={{ height: `${(100 * chance) / highest}%` }}
            title={`${nameOf({ first: range, last: range })}: ${formatChance(chance)}`}
          />
        ))}
      </div>
      <div className={styles.names} aria-hidden>
        <span>{nameOf({ first: 0, last: 0 })}</span>
        <span>{nameOf({ first: middle, last: middle })}</span>
        <span>{nameOf({ first: count - 1, last: count - 1 })}</span>
      </div>
      <figcaption>
        {span ? `Chosen: ${nameOf(span)} pesos per dollar` : "The chance of each range, in pesos per dollar"}
      </figcaption>
    </figure>
  );
}
