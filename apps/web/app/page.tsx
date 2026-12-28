import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";

import { ArrowLink } from "@/components/landing/ArrowLink";
import { ClosingScene } from "@/components/landing/ClosingScene";
import { Corners } from "@/components/landing/Corners";
import { Film } from "@/components/landing/Film";
import { LandingMarkets } from "@/components/landing/LandingMarkets";
import { OpenQuestions } from "@/components/landing/OpenQuestions";
import { RisingFooter } from "@/components/landing/RisingFooter";
import { type Statement, Statements } from "@/components/landing/Statements";
import { Footer } from "@/components/site/Footer";
import { JsonLd } from "@/components/site/JsonLd";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE } from "@/lib/site";

import styles from "./page.module.css";

export const metadata = pageMetadata({ path: "/", description: SITE.summary });

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-landing", display: "swap" });

const STATEMENTS: readonly Statement[] = [
  {
    text: [
      "Fair Guess is the",
      "first",
      "distribution market on Stellar. One pool prices the whole forecast.",
    ],
    href: "/docs/distribution-markets",
    link: "Read about distribution markets",
  },
  {
    text: ["The contract", "holds the money.", "Nobody can take it out of an open market."],
    href: "/docs/contract",
    link: "Read the contract page",
  },
  {
    text: [
      "Prices come from",
      "Reflector.",
      "Event results are copied from Polymarket by the Fair Guess server.",
    ],
    href: "/docs/results",
    link: "See every source",
  },
  {
    text: ["No valid result? Everyone gets a", "full refund,", "fees included."],
    href: "/docs/results#refunds",
    link: "See when refunds apply",
  },
];

export default function LandingPage() {
  return (
    <div className={`${styles.page} ${jakarta.variable}`} data-font="landing">
      <JsonLd
        facts={{ "@type": "WebSite", name: SITE.name, url: SITE.url.href, description: SITE.summary }}
      />
      <Corners>
        <main>
          <LandingMarkets>
            <Film />
            <section className={styles.questions}>
              <div className={styles.row}>
                <h2>Open questions</h2>
                <Link href="/markets">All markets</Link>
              </div>
              <OpenQuestions />
            </section>
            <Statements statements={STATEMENTS} />
            <ClosingScene>
              <ArrowLink href="/markets">Start trading</ArrowLink>
            </ClosingScene>
          </LandingMarkets>
        </main>
      </Corners>
      <RisingFooter>
        <Footer />
      </RisingFooter>
    </div>
  );
}
