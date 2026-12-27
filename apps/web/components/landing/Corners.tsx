import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowLink } from "@/components/landing/ArrowLink";
import { MeetingBar } from "@/components/landing/MeetingBar";
import { Logo } from "@/components/site/Logo";
import { ThemeButton } from "@/components/site/ThemeButton";

import styles from "./Corners.module.css";

const LINKS: { href: Route; text: string }[] = [
  { href: "/markets", text: "Markets" },
  { href: "/protect", text: "Protect" },
  { href: "/docs", text: "Guide" },
];

/** The navigation of the landing page: four parts in the corners of the screen, which meet in one bar
    at the bottom while the page scrolls. The order here is the order in the bar. */
export function Corners({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <MeetingBar className={styles.bar}>
        <div className={`${styles.chip} ${styles.brand}`}>
          <Logo />
          <span className={styles.network}>Testnet</span>
        </div>
        <nav className={`${styles.chip} ${styles.links}`} aria-label="Main">
          {LINKS.map(({ href, text }) => (
            <Link key={href} href={href}>
              {text}
            </Link>
          ))}
        </nav>
        <div className={`${styles.chip} ${styles.theme}`}>
          <ThemeButton />
        </div>
        <div className={`${styles.chip} ${styles.start}`}>
          <ArrowLink href="/markets" isSmall>
            Start
          </ArrowLink>
        </div>
      </MeetingBar>
      {children}
    </div>
  );
}
