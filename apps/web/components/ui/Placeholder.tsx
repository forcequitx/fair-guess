import type { ReactNode } from "react";

import styles from "./Placeholder.module.css";

/** Fills a container that has nothing to show, or whose content could not be read. */
export function Placeholder({ icon, text, action }: { icon: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div className={styles.placeholder}>
      <span className={styles.icon}>{icon}</span>
      <p>{text}</p>
      {action}
    </div>
  );
}
