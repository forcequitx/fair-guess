import type { ReactNode } from "react";

import styles from "./ForecastWithFacts.module.css";

type Fact = { name: string; value: ReactNode; note?: ReactNode };

type Props = {
  /** The first one stands out. */
  facts: readonly Fact[];
  /** A button at the end of the row of numbers. */
  action?: ReactNode;
  /** The two ends of the line at the bottom of the card. */
  foot?: readonly [ReactNode, ReactNode];
  /** A chart that takes the height the card has left. */
  children: ReactNode;
};

/** A row of numbers over a forecast, as the content of a large card. */
export function ForecastWithFacts({ facts, action, foot, children }: Props) {
  return (
    <div className={styles.layout}>
      <div className={styles.row}>
        <dl className={styles.facts}>
          {facts.map(({ name, value, note }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
              {note && <dd className={styles.note}>{note}</dd>}
            </div>
          ))}
        </dl>
        {action && <div className={styles.action}>{action}</div>}
      </div>
      {children}
      {foot && (
        <p className={styles.foot}>
          <span>{foot[0]}</span>
          <span>{foot[1]}</span>
        </p>
      )}
    </div>
  );
}
