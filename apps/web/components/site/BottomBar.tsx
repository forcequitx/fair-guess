"use client";

import type { Icon } from "@phosphor-icons/react";
import { BookOpenTextIcon, BriefcaseIcon, ChartBarIcon, UmbrellaIcon } from "@phosphor-icons/react/ssr";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "./BottomBar.module.css";

const LINKS: { href: Route; text: string; icon: Icon }[] = [
  { href: "/markets", text: "Markets", icon: ChartBarIcon },
  { href: "/protect", text: "Protect", icon: UmbrellaIcon },
  { href: "/positions", text: "Portfolio", icon: BriefcaseIcon },
  { href: "/docs", text: "Guide", icon: BookOpenTextIcon },
];

/** The main pages at the bottom of a phone. Wider screens have these links in the header. */
export function BottomBar() {
  const pathname = usePathname();
  return (
    <nav className={styles.bar} aria-label="Main">
      {LINKS.map(({ href, text, icon: LinkIcon }) => (
        <Link
          key={href}
          href={href}
          className={styles.link}
          aria-current={pathname.startsWith(href) ? "page" : undefined}
        >
          <LinkIcon size={22} weight={pathname.startsWith(href) ? "fill" : "regular"} aria-hidden />
          {text}
        </Link>
      ))}
    </nav>
  );
}
