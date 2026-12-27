import type { ReactNode } from "react";

import styles from "./Panel.module.css";

/** One subject on a page, in a card of its own. */
export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={styles.panel}>
      {title && <h2 className={styles.title}>{title}</h2>}
      {children}
    </section>
  );
}
