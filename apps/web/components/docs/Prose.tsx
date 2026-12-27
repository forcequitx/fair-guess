import type { ReactNode } from "react";

import styles from "./Prose.module.css";

/** Text to read, with the spacing of its paragraphs, lists and tables. */
export function Prose({ children }: { children: ReactNode }) {
  return <div className={styles.prose}>{children}</div>;
}
