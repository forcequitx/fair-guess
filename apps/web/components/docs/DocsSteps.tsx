import type { ReactNode } from "react";

import styles from "./DocsSteps.module.css";

/** Things to do one after the other. The outer box keeps the list styles of the text away. */
export function DocsSteps({ steps }: { steps: readonly { title: string; text: ReactNode }[] }) {
  return (
    <div>
      <ol>
        {steps.map(({ title, text }, i) => (
          <li key={title} className={styles.step}>
            <span className={styles.number} aria-hidden>
              {i + 1}
            </span>
            <div>
              <h3>{title}</h3>
              <p className={styles.text}>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
