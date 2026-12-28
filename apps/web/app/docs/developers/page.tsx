import { CodeIcon, CubeIcon, DatabaseIcon, LightningIcon, PlugsIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Callout } from "@/components/docs/Callout";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import { PageCards } from "@/components/docs/PageCards";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { CRYPTO_FEED, CURRENCY_FEED, PUBLIC_RPC_URL, USDC_ISSUER } from "@fair-guess/kit/addresses";
import { READ_WITH_API, READ_WITH_CLI, READ_WITH_KIT } from "@/lib/code-samples";
import { docsMetadata } from "@/lib/docs-pages";
import { contractUrl } from "@/lib/explorer";
import { REPOSITORY_URL, SITE } from "@/lib/site";
import { CONTRACT_ID } from "@/lib/stellar/config";

const PATH = "/docs/developers";

export const metadata = docsMetadata(PATH);

const PARTS = [
  {
    id: "first-read",
    title: "Read a forecast",
    content: (
      <>
        <p>Each of these examples returns the chance of every range in a market. None of them needs money.</p>
        <CodeBlock
          samples={[
            { name: "TypeScript", language: "typescript", code: READ_WITH_KIT },
            { name: "Stellar CLI", language: "shell", code: READ_WITH_CLI },
            { name: "API", language: "shell", code: READ_WITH_API },
          ]}
        />
        <Callout>
          The TypeScript kit is not on npm. The{" "}
          <ExternalLink href={REPOSITORY_URL}>Fair Guess repository</ExternalLink> holds it, and{" "}
          <Link href="/docs/kit#install">Get the kit</Link> shows how to add it to a project.
        </Callout>
      </>
    ),
  },
  {
    id: "tools",
    title: "Which tool to use",
    content: (
      <DocsTable
        head={["Tool", "Good for", "Data"]}
        rows={[
          [
            "TypeScript kit",
            "Apps, bots and scripts that read, trade or create markets",
            "Live, from the contract",
          ],
          ["Data API", "Websites, charts and lists, in any language", "A few seconds behind"],
          ["Contract calls", "Other contracts, and any other language", "Live"],
        ]}
      />
    ),
  },
  {
    id: "addresses",
    title: "Network and addresses",
    content: (
      <>
        <DocsTable
          head={["Name", "Value"]}
          rows={[
            ["Network", "Stellar testnet"],
            ["RPC server", <code key="rpc">{PUBLIC_RPC_URL}</code>],
            [
              "Market contract",
              <ExternalLink key="market" href={contractUrl(CONTRACT_ID)}>
                {CONTRACT_ID}
              </ExternalLink>,
            ],
            ["Test USDC, issuer", <code key="usdc">{USDC_ISSUER}</code>],
            [
              "Reflector, currencies",
              <ExternalLink key="currencies" href={contractUrl(CURRENCY_FEED)}>
                {CURRENCY_FEED}
              </ExternalLink>,
            ],
            [
              "Reflector, crypto",
              <ExternalLink key="crypto" href={contractUrl(CRYPTO_FEED)}>
                {CRYPTO_FEED}
              </ExternalLink>,
            ],
            ["Data API", <code key="api">{new URL("/api", SITE.url).href}</code>],
          ]}
        />
      </>
    ),
  },
  {
    id: "numbers",
    title: "How numbers are written",
    content: (
      <DocsTable
        head={["Number", "In the contract", "Example"]}
        rows={[
          ["Money and shares", "Whole number with 7 decimals", "10000000 is $1"],
          ["Chances in forecast", "Whole number with 7 decimals", "4130000 is 41.3%"],
          ["Rates and prices", "Whole number with 14 decimals", "2000000000000000 is 20"],
          ["Time", "Unix time in seconds, UTC", "1798266415"],
          ["Ranges", "Counted from 0, first and last included", "14 to 19 are six ranges"],
        ]}
      />
    ),
  },
  {
    id: "next",
    title: "Next steps",
    content: (
      <PageCards
        pages={[
          { path: "/docs/kit", icon: CodeIcon },
          { path: "/docs/data-api", icon: DatabaseIcon },
          { path: "/docs/contract", icon: CubeIcon },
          { path: "/docs/forecasts-in-contracts", icon: PlugsIcon },
          { path: "/docs/events-and-errors", icon: LightningIcon },
        ]}
      />
    ),
  },
];

export default function DevelopersPage() {
  return (
    <DocsPage
      path={PATH}
      lead="All market data of Fair Guess is public. Reading it needs no key, and anyone can trade and create price markets through the contract."
      parts={PARTS}
    />
  );
}
