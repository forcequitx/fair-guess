import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import styles from "./Button.module.css";

type Props<Path extends string> = {
  href: Route<Path>;
  variant?: "primary" | "secondary";
  isWide?: boolean;
  children: ReactNode;
};

/** Looks like a button and goes to another page. */
export function ButtonLink<Path extends string>(props: Props<Path>) {
  const { href, variant = "primary", isWide = false, children } = props;
  return (
    <Link href={href} className={`${styles.button} ${styles[variant]} ${isWide ? styles.wide : ""}`}>
      {children}
    </Link>
  );
}
