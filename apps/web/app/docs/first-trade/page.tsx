import Link from "next/link";

import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsSteps } from "@/components/docs/DocsSteps";
import { docsMetadata } from "@/lib/docs-pages";

const PATH = "/docs/first-trade";

export const metadata = docsMetadata(PATH);

const PREPARE = [
  {
    title: "Create a test wallet",
    text: (
      <>
        Select <b>Connect</b> at the top of the <Link href="/markets">markets page</Link>, then{" "}
        <b>Create a test wallet</b>. The wallet is created in the browser and filled with free test money.
        This takes about half a minute. <Link href="/docs/wallets">Other Stellar wallets</Link> work as well.
      </>
    ),
  },
  {
    title: "Open a market",
    text: (
      <>
        Select a market on the <Link href="/markets">list of all markets</Link>. The page shows every range
        with its chance.
      </>
    ),
  },
];

const TRADE = [
  {
    title: "Choose a range",
    text: "Drag over the columns of the forecast, or move the two handles under them. The From and To buttons beside the amount and the Pick buttons in the list do the same.",
  },
  {
    title: "Check the chance",
    text: "The chance of the chosen range stands above the chart. A narrow range is less likely, so it costs less and pays more.",
  },
  {
    title: "Enter an amount",
    text: "Type how many dollars to spend, such as $50. The ticket shows what the shares pay if they win, the average price and the fee.",
  },
  {
    title: "Place the trade",
    text: "Select the Buy button, which names the range, and approve the transaction in the wallet. A test wallet signs by itself.",
  },
];

const PARTS = [
  { id: "prepare", title: "Before the first trade", content: <DocsSteps steps={PREPARE} /> },
  {
    id: "trade",
    title: "Set and place the trade",
    content: (
      <>
        <DocsSteps steps={TRADE} />
        <Callout>
          Other people can trade at the same time, so the price can change. The contract refuses a trade that
          has become more than 2% more expensive than shown.
        </Callout>
      </>
    ),
  },
  {
    id: "afterwards",
    title: "After the trade",
    content: (
      <p>
        The shares appear in the <Link href="/positions">portfolio</Link> and on the page of the market. While
        the market is open they can be <Link href="/docs/selling">sold again</Link>. After the result, the
        payout is sent to the wallet.
      </p>
    ),
  },
];

export default function FirstTradePage() {
  return (
    <DocsPage
      path={PATH}
      lead="A first trade needs no sign-up, no installation and no real money. All steps take place in the browser."
      parts={PARTS}
    />
  );
}
