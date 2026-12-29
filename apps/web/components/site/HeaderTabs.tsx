"use client";

import type { Route } from "next";
import Link from "next/link";
import { useEffect, useRef } from "react";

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
  const row = useRef<HTMLElement>(null);

  /** On a phone the open tab can lie outside the screen. `scrollIntoView` could move the page as well. */
  useEffect(() => {
    const [box, open] = [row.current, row.current?.querySelector("[aria-current]")];
    if (!box || !open) return;
    const [around, tab] = [box.getBoundingClientRect(), open.getBoundingClientRect()];
    if (tab.left < around.left || tab.right > around.right) {
      box.scrollLeft += tab.left + tab.width / 2 - (around.left + around.width / 2);
    }
  }, [current]);

  return (
    <nav ref={row} className={styles.nav} aria-label={label}>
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
