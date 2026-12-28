import type { ReactNode } from "react";

import styles from "./PreviewLayout.module.css";

type Props = {
  facts: readonly { name: string; value: ReactNode }[];
  /** A chart that takes the height the card has left. */
  children: ReactNode;
};

/** A row of numbers over the first forecast of a new market. */
export function PreviewLayout({ facts, children }: Props) {
  return (
    <div className={styles.preview}>
      <dl className={styles.facts}>
        {facts.map(({ name, value }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {children}
    </div>
  );
}
