import type { ReactNode } from "react";

import styles from "./ForecastWithFacts.module.css";

type Fact = { name: string; value: string; note?: string | undefined };

type Props = {
  /** The first one is the largest. */
  facts: readonly [Fact, ...Fact[]];
  /** The two ends of the line at the bottom of the card. */
  foot: readonly [ReactNode, ReactNode];
  /** The chart. */
  children: ReactNode;
};

/** A few numbers beside a forecast, as the content of a large card. */
export function ForecastWithFacts({ facts, foot, children }: Props) {
  return (
    <>
      <div className={styles.parts}>
        <dl className={styles.facts}>
          {facts.map(({ name, value, note }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
              {note && <dd className={styles.note}>{note}</dd>}
            </div>
          ))}
        </dl>
        {children}
      </div>
      <p className={styles.foot}>
        <span>{foot[0]}</span>
        <span>{foot[1]}</span>
      </p>
    </>
  );
}
