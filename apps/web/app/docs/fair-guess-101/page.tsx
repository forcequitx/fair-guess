import { ChartBarIcon, CoinsIcon, CursorClickIcon, FlagCheckeredIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { ExampleChances } from "@/components/docs/ExampleChances";
import { Flow } from "@/components/docs/Flow";
import { PageCards } from "@/components/docs/PageCards";
import { docsMetadata } from "@/lib/docs-pages";
import { EXAMPLE_BUDGET, EXAMPLE_SPAN, examplePurchase } from "@/lib/example-market";
import { formatChance, formatMoney, formatWholeMoney } from "@/lib/format";

const PATH = "/docs/fair-guess-101";

export const metadata = docsMetadata(PATH);

const { chance, shares } = examplePurchase();

const PARTS = [
  {
    id: "how-it-works",
    title: "How it works",
    content: (
      <Flow
        steps={[
          { icon: ChartBarIcon, title: "Forecast", text: "A market shows the chance of every range" },
          { icon: CursorClickIcon, title: "Trade", text: "A trader buys the ranges that look too cheap" },
          { icon: FlagCheckeredIcon, title: "Result", text: "The final number falls into one range" },
          { icon: CoinsIcon, title: "Payout", text: "Each share of that range pays $1" },
        ]}
      />
    ),
    parts: [
      {
        id: "markets",
        title: "A market asks for a number",
        content: (
          <>
            <p>
              Every market asks one question about the future, such as where the peso will be in one month.
              The possible results are cut into ranges, and each range has a chance. All chances together make
              100%.
            </p>
            <ExampleChances span={null} />
          </>
        ),
      },
      {
        id: "shares",
        title: "A share pays $1 when its range is right",
        content: (
          <>
            <p>
              A trade starts with a range. Each share of it pays <code>$1.00</code> when the result falls
              inside, and nothing when it falls outside. A range with a chance of 41% costs about{" "}
              <code>41¢</code> a share.
            </p>
            <p>
              A range can be narrow or wide, because neighbouring ranges are bought together in one trade.
              Here, a trader expects 19 to 20 pesos per dollar. Those four ranges have a chance of{" "}
              {formatChance(chance)}, and {formatWholeMoney(EXAMPLE_BUDGET)} buys {shares.toFixed(1)} shares.
              If the result is in there, they pay {formatMoney(shares)}.
            </p>
            <ExampleChances span={EXAMPLE_SPAN} />
          </>
        ),
      },
      {
        id: "pool",
        title: "One pool is always there to trade with",
        content: (
          <>
            <p>
              Trades do not wait for another trader. One pool of money sells all ranges of a market and buys
              them back. A purchase makes its ranges more expensive and all others cheaper at the same moment,
              so the chances always make 100%.
            </p>
            <p>
              Whoever creates a market supplies its pool. Fair Guess does this for its own markets, and anyone
              can <Link href="/docs/create-a-market">create a market</Link> on a price as well.
            </p>
          </>
        ),
      },
      {
        id: "result",
        title: "The result pays the winners",
        content: (
          <p>
            Trading stops before the result is known. Then the contract reads the final price, or the Fair
            Guess server copies the result of the event, and one range wins. Payouts go to the wallet by
            themselves. <Link href="/docs/results">Results and refunds</Link> describes every source.
          </p>
        ),
      },
    ],
  },
  {
    id: "custody",
    title: "Who holds the money",
    content: (
      <>
        <p>
          A wallet signs every trade, and a public contract on Stellar holds the money of all markets. Nobody,
          including Fair Guess, can take it out of an open market.
        </p>
        <Callout isWarning>
          Fair Guess runs on Stellar testnet with test money, which has no value. The contract has not been
          audited.
        </Callout>
      </>
    ),
  },
  {
    id: "next",
    title: "Next steps",
    content: (
      <PageCards
        pages={[
          { path: "/docs/first-trade", icon: CursorClickIcon },
          { path: "/docs/distribution-markets", icon: ChartBarIcon },
        ]}
      />
    ),
  },
];

export default function IntroductionPage() {
  return (
    <DocsPage
      path={PATH}
      lead="Fair Guess is the first distribution market on Stellar, a new kind of prediction market. In most prediction markets, a number question becomes a pile of yes or no bets. On Fair Guess, traders pick a range around their best guess. If the result lands inside, they win."
      parts={PARTS}
    />
  );
}
