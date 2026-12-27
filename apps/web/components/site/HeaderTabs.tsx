import type { Route } from "next";
import Link from "next/link";

import styles from "./HeaderTabs.module.css";

export type HeaderTab = { href: Route; text: string };

type Props = {
  label: string;
  tabs: readonly HeaderTab[];
  /** The address of the open tab. */
  current: string | null;
};

/** The second row of the header. */
export function HeaderTabs({ label, tabs, current }: Props) {
  return (
    <nav className={styles.nav} aria-label={label}>
      {tabs.map(({ href, text }) => (
        <Link
          key={href}
          href={href}
          className={styles.link}
          aria-current={current === href ? "page" : undefined}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}
