import {
  ChartBarIcon,
  CodeIcon,
  CoinsIcon,
  CubeIcon,
  DatabaseIcon,
  LightbulbIcon,
  PlusCircleIcon,
  ReceiptIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  TargetIcon,
  WarningIcon,
} from "@phosphor-icons/react/ssr";

import { CodeBlock } from "@/components/docs/CodeBlock";
import { PageCards } from "@/components/docs/PageCards";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { READ_WITH_API, READ_WITH_CLI, READ_WITH_KIT } from "@/lib/code-samples";
import { docsMetadata } from "@/lib/docs-pages";
import { EXAMPLE_MARKET } from "@/lib/example-market";

import styles from "./page.module.css";

export const metadata = docsMetadata("/docs");

const { chances } = EXAMPLE_MARKET.pool;
const highest = Math.max(...chances);

export default function DocsOverviewPage() {
  return (
    <div className={styles.overview}>
      <div className={styles.outline} aria-hidden>
        {chances.map((chance, i) => (
          <span key={i} style={{ height: `${(100 * chance) / highest}%` }} />
        ))}
      </div>
      <header className={styles.head}>
        <h1>Fair Guess Documentation</h1>
        <p>
          Fair Guess is the first distribution market on Stellar, a new kind of prediction market where
          traders pick a range instead of yes or no.
        </p>
      </header>
      <section className={styles.quickstart}>
        <div>
          <h2>Developer quickstart</h2>
          <p>Read a live forecast from Stellar testnet with a few lines. No key and no sign-up is needed.</p>
          <ButtonLink href="/docs/developers">Start building</ButtonLink>
        </div>
        <CodeBlock
          samples={[
            { name: "TypeScript", language: "typescript", code: READ_WITH_KIT },
            { name: "Stellar CLI", language: "shell", code: READ_WITH_CLI },
            { name: "API", language: "shell", code: READ_WITH_API },
          ]}
        />
      </section>
      <section className={styles.part}>
        <h2>Get to know Fair Guess</h2>
        <p>Start with the idea, then place a trade with free test money.</p>
        <PageCards
          pages={[
            { path: "/docs/fair-guess-101", icon: LightbulbIcon },
            { path: "/docs/distribution-markets", icon: ChartBarIcon },
            { path: "/docs/first-trade", icon: RocketLaunchIcon },
          ]}
        />
      </section>
      <section className={styles.part}>
        <h2>Go deeper</h2>
        <PageCards
          pages={[
            { path: "/docs/payouts", icon: CoinsIcon },
            { path: "/docs/results", icon: TargetIcon },
            { path: "/docs/fees", icon: ReceiptIcon },
            { path: "/docs/bill-protection", icon: ShieldCheckIcon },
            { path: "/docs/create-a-market", icon: PlusCircleIcon },
            { path: "/docs/risks", icon: WarningIcon },
            { path: "/docs/kit", icon: CodeIcon },
            { path: "/docs/data-api", icon: DatabaseIcon },
            { path: "/docs/contract", icon: CubeIcon },
          ]}
        />
      </section>
    </div>
  );
}
