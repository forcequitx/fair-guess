import type { Route } from "next";
import Link from "next/link";

import { Logo } from "@/components/site/Logo";
import { SITE } from "@/lib/site";

import styles from "./Footer.module.css";

const GROUPS: { title: string; links: { href: Route; text: string }[] }[] = [
  {
    title: "Markets",
    links: [
      { href: "/markets?kind=currencies", text: "Currencies" },
      { href: "/markets?kind=crypto", text: "Crypto" },
      { href: "/markets?kind=events", text: "Events" },
      { href: "/protect", text: "Bill protection" },
      { href: "/create", text: "Create a market" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/docs/fair-guess-101", text: "How it works" },
      { href: "/docs/distribution-markets", text: "Distribution markets" },
      { href: "/docs/first-trade", text: "Place a first trade" },
      { href: "/docs/payouts", text: "Prices and payouts" },
    ],
  },
  {
    title: "Documentation",
    links: [
      { href: "/docs/results", text: "Results and refunds" },
      { href: "/docs/fees", text: "Fees and limits" },
      { href: "/docs/developers", text: "Developers" },
      { href: "/docs/risks", text: "Risks" },
    ],
  },
];

/** The landing page moves the parts with `data-rise`. */
export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.columns}>
          <div className={styles.about}>
            <div data-rise>
              <Logo />
            </div>
            <p data-rise>{SITE.tagline}</p>
          </div>
          {GROUPS.map(({ title, links }) => (
            <nav key={title} className={styles.group} aria-label={title}>
              <p className={styles.title} data-rise>
                {title}
              </p>
              {links.map(({ href, text }) => (
                <Link key={href} href={href} data-rise>
                  {text}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <hr className={styles.line} data-rise="line" />
        <div className={styles.legal}>
          <p data-rise>
            Fair Guess runs on Stellar testnet with test money. It is not insurance or financial advice.
          </p>
          <nav className={styles.papers} aria-label="Legal">
            <Link href="/terms" data-rise>
              Terms
            </Link>
            <Link href="/privacy" data-rise>
              Privacy
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
