import Link from "next/link";

import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import { ExampleChances } from "@/components/docs/ExampleChances";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { docsMetadata } from "@/lib/docs-pages";
import { spanBetween } from "@/lib/example-market";

const PATH = "/docs/distribution-markets";

export const metadata = docsMetadata(PATH);

const PARTS = [
  {
    id: "distribution",
    title: "What a distribution is",
    content: (
      <>
        <p>
          A distribution shows every possible result together with its chance. It says more than a single
          guess: it also shows how sure the market is. A narrow hill means that most traders agree, and a wide
          one that much is still open.
        </p>
        <ExampleChances span={null} />
        <p>
          On a distribution market, this whole picture is what people trade. Every trade changes its shape,
          and the shape at any moment is the forecast.
        </p>
      </>
    ),
  },
  {
    id: "problem",
    title: "The limit of yes and no",
    content: (
      <>
        <p>
          A yes/no market can only ask about one line, such as whether the peso ends above 20. A question with
          a number for an answer has to be cut into many of these markets, and each one has its own buyers,
          sellers and price.
        </p>
        <p>
          An example from December 26, 2026: Polymarket asked how many posts Elon Musk makes in one week with
          30 separate yes/no markets. The view “280 to 399 posts” takes 6 of them. One share of every range
          cost $1.05 together, although exactly one of them pays $1.
        </p>
      </>
    ),
  },
  {
    id: "comparison",
    title: "What changes",
    content: (
      <DocsTable
        head={["", "Separate yes/no markets", "Distribution market"]}
        rows={[
          ["Forecast", "One price for each line", "One forecast for all results"],
          ["Money to trade against", "Split over all markets", "One pool behind every range"],
          ["A view over several ranges", "One trade for each", "One trade"],
          ["Sum of the chances", "Can be above or below 100%", "Always 100%"],
          ["A trade in one range", "Leaves the others unchanged", "Moves all others at once"],
        ]}
      />
    ),
  },
  {
    id: "one-pool",
    title: "How one pool can price everything",
    content: (
      <>
        <p>
          The pool follows a formula by the economist Robin Hanson, called the logarithmic market scoring
          rule. It works out the price of every range from the shares that were sold so far, and it keeps the
          sum at 100%. Its largest possible loss is known before the market opens, and the money for it is in
          the contract from the start.
        </p>
        <p>A view can cover any ranges. Shares of the outer ones pay when the number moves far:</p>
        <ExampleChances span={spanBetween(20.5, 22)} />
        <p>
          <Link href="/docs/bill-protection">Bill protection</Link> goes one step further and buys a different
          number of shares in each range.
        </p>
      </>
    ),
  },
  {
    id: "origin",
    title: "Where the idea comes from",
    content: (
      <>
        <p>
          The name and the idea of trading a whole distribution come from Paradigm&apos;s article{" "}
          <ExternalLink href="https://www.paradigm.xyz/writing/distribution-markets">
            Distribution Markets
          </ExternalLink>
          . It describes smooth curves. Fair Guess cuts the number into ranges instead, which keeps every
          payout simple: $1 or nothing.
        </p>
        <Callout>
          Fair Guess is the first distribution market on Stellar: one pool prices the whole forecast.
        </Callout>
      </>
    ),
  },
];

export default function DistributionMarketsPage() {
  return (
    <DocsPage
      path={PATH}
      lead="A distribution market is a new kind of prediction market. It trades the whole forecast of a number, not one yes or no."
      parts={PARTS}
    />
  );
}
