import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import type { Route } from "next";
import Link from "next/link";

import styles from "./ArrowLink.module.css";

type Props<Path extends string> = { href: Route<Path>; isSmall?: boolean; children: string };

/** The main action of a scene: a few words and a round arrow. */
export function ArrowLink<Path extends string>({ href, isSmall = false, children }: Props<Path>) {
  return (
    <Link href={href} className={`${styles.link} ${isSmall ? styles.isSmall : ""}`}>
      {children}
      <span className={styles.circle}>
        <ArrowRightIcon size="1.2em" weight="bold" aria-hidden />
      </span>
    </Link>
  );
}
