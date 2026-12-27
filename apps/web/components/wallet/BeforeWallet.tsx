import type { ReactNode } from "react";

import styles from "./BeforeWallet.module.css";

type Props = {
  /** For a visitor whose wallet connects again in a moment. */
  remembered: ReactNode;
  /** For a visitor without a wallet. */
  none: ReactNode;
};

/** Shows the right one of two before React has started. The server does not know the visitor, so the page
    carries both, and a script in the head of the page decides. */
export function BeforeWallet({ remembered, none }: Props) {
  return (
    <>
      <div className={styles.remembered}>{remembered}</div>
      <div className={styles.none}>{none}</div>
    </>
  );
}
