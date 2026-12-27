import type { Icon } from "@phosphor-icons/react";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import type { Route } from "next";
import Link from "next/link";

import { docsPageAt } from "@/lib/docs-pages";
import { NOT_IN_TEXT } from "@/lib/page-markdown";

import styles from "./PageCards.module.css";

/** Links to other pages of the documentation with what they answer. */
export function PageCards({ pages }: { pages: readonly { path: Route; icon: Icon }[] }) {
  return (
    <div className={styles.cards} {...{ [NOT_IN_TEXT]: "" }}>
      {pages.map(({ path, icon: Icon }) => {
        const { title, description } = docsPageAt(path);
        return (
          <Link key={path} href={path} className={styles.card}>
            <Icon size={24} className={styles.icon} aria-hidden />
            <span className={styles.title}>
              {title} <ArrowRightIcon size={16} aria-hidden />
            </span>
            <span className={styles.text}>{description}</span>
          </Link>
        );
      })}
    </div>
  );
}
