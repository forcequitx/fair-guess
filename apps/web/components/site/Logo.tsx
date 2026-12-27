import Link from "next/link";

import { SITE } from "@/lib/site";

import styles from "./Logo.module.css";

/** Five columns of a forecast, with the likely ones in the colour of the brand. */
export function Logo() {
  return (
    <Link href="/" className={styles.logo}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <rect y="15" width="4" height="10" rx="1.5" className={styles.outside} />
        <rect x="5.5" y="8" width="4" height="17" rx="1.5" className={styles.inside} />
        <rect x="11" y="1" width="4" height="24" rx="1.5" className={styles.inside} />
        <rect x="16.5" y="8" width="4" height="17" rx="1.5" className={styles.inside} />
        <rect x="22" y="15" width="4" height="10" rx="1.5" className={styles.outside} />
      </svg>
      <span className={styles.name}>{SITE.name}</span>
    </Link>
  );
}
