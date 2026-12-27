import { type CSSProperties, Fragment } from "react";

import styles from "./RisingWords.module.css";

/** A headline whose words rise out of their line one after another. An element around it sets `--in` and
    `--out`, each from 0 to 1. Without them, the whole headline is there. */
export function RisingWords({ children }: { children: string }) {
  const words = children.split(" ");
  return words.map((word, i) => (
    <Fragment key={i}>
      <span className={styles.line}>
        <span style={{ "--place": i / words.length } as CSSProperties}>{word}</span>
      </span>{" "}
    </Fragment>
  ));
}
