import Link from "next/link";

import { buy } from "@fair-guess/kit/trade";

import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsSteps } from "@/components/docs/DocsSteps";
import { DocsTable } from "@/components/docs/DocsTable";
import { docsMetadata } from "@/lib/docs-pages";
import { EXAMPLE_BUDGET, EXAMPLE_MARKET, EXAMPLE_POOL, examplePurchase } from "@/lib/example-market";
import { formatChange, formatMoney, formatWholeMoney } from "@/lib/format";

const PATH = "/docs/create-a-market";

export const metadata = docsMetadata(PATH);

const { cost, shares } = examplePurchase();
const pool = formatWholeMoney(EXAMPLE_POOL);
const spent = formatWholeMoney(EXAMPLE_BUDGET);
const unlikelyShares = buy(EXAMPLE_MARKET, [0], EXAMPLE_BUDGET).shares[0] ?? 0;

/** What a trader of the example gets, and what the creator does. */
function outcomeRow(trade: string, result: string, payout: number) {
  const change = cost - payout;
  return [trade, result, formatMoney(payout), formatMoney(EXAMPLE_POOL + change), formatChange(change)];
}

const CREATE = [
  {
    title: "Connect a wallet",
    text: (
      <>
        Select <b>Connect</b> at the top of the page. A <Link href="/docs/wallets">test wallet</Link> is
        filled with free test USDC, which pays the pool.
      </>
    ),
  },
  {
    title: "Choose a price",
    text: (
      <>
        Open <Link href="/create">Create a market</Link> and select <b>Price</b>. The menu has the coins under
        Crypto and the rates under Currencies.
      </>
    ),
  },
  {
    title: "Set the result, the forecast and the pool",
    text: "The card beside the form shows the question, the first forecast and the most that the pool can lose. It follows every change.",
  },
  {
    title: "Create the market",
    text: "Select Create market and approve the transaction in the wallet. A test wallet signs by itself. The button View market is ready a few seconds later.",
  },
];

const FINISH = [
  {
    title: "Settle",
    text: "The button opens the page of the market, where Settle market reads the result. Reflector keeps its prices for less than a day. A market that nobody settles in that time can only be refunded.",
  },
  {
    title: "Pay traders",
    text: "Each click pays up to 20 traders, so a market with 50 unpaid traders needs three clicks.",
  },
  {
    title: "Collect",
    text: "The rest of the pool goes to the wallet that created the market. The button appears once every position is paid.",
  },
];

const PARTS = [
  {
    id: "creator",
    title: "What a creator does",
    content: (
      <>
        <p>
          Every market needs a pool of money that sells all ranges and pays the winners. The wallet that
          creates a market supplies this pool in test USDC. In return, it receives the 1% fee of every trade
          and the money that traders lose.
        </p>
        <p>
          The pool is also at risk. Traders who guess better than the market win their profit from it. In a
          short market, someone who follows live prices can take a few percent of the pool on average. The
          fees make up for that only when many others trade too.
        </p>
        <p>
          The page offers the price of Bitcoin, Ethereum, Solana, XRP and Stellar, and the rate of the euro,
          the pound, the Canadian dollar, the Mexican peso and the Brazilian real. Only the Fair Guess server
          can create markets on events.
        </p>
      </>
    ),
  },
  { id: "steps", title: "Step by step", content: <DocsSteps steps={CREATE} /> },
  {
    id: "fields",
    title: "What each field means",
    content: (
      <>
        <DocsTable
          head={["Field", "Choices", "Meaning"]}
          rows={[
            [
              "Result",
              "15 min, 1 hour or 1 day for a coin. 1 week, 2 weeks or 1 month for a currency",
              "How long the market runs until the price that decides it. A coin closes at a full five minutes and leaves time to sign, so its market can be a few minutes longer. A currency always closes at the same hour of a workday, so its market can be a few days shorter.",
            ],
            [
              "Forecast",
              "Narrow, Usual or Wide",
              "How far the first chances spread around the current price. Usual is how far this price normally moves until the result, Narrow is 0.6 times that, and Wide is 1.6 times.",
            ],
            [
              "Pool",
              "$100 to $100,000",
              "The money behind the market. In a larger pool, each trade moves the chances less, and more can be won or lost.",
            ],
          ]}
        />
        <p>
          The ranges follow from these choices. A market can be created only while Reflector has a price that
          is not older than 15 minutes.
        </p>
      </>
    ),
  },
  {
    id: "example",
    title: "What the pool can win and lose",
    content: (
      <>
        <p>
          A market follows pesos per dollar for one month. It opened at 20 pesos, and its creator put in a
          pool of {pool}. One trader spends {spent}, and nobody else trades.
        </p>
        <DocsTable
          head={["The trader buys", "Result", "Payout", "Back to the creator", "Gain or loss"]}
          rows={[
            outcomeRow("19.00 – 20.00", "20.40", 0),
            outcomeRow("19.00 – 20.00", "19.50", shares),
            outcomeRow("Below 18.00", "17.90", unlikelyShares),
          ]}
        />
        <p>
          The last row shows the risk. An unlikely range is cheap, so {spent} buys many shares of it, and each
          of them pays $1 if it wins. With more money on that range, almost the whole pool could be lost.
        </p>
        <Callout>
          The pool can never lose more than its creator put in. The contract sets its prices so that every
          winner can be paid, whichever range wins.
        </Callout>
      </>
    ),
  },
  {
    id: "return",
    title: "What comes back, and when",
    content: (
      <>
        <p>
          Trading stops for the last quarter of the market. In a short market it stops even earlier, because
          the prices that decide the result begin to form before the close. The contract reads the result at
          the close. The winners are paid first. Then everything that is left goes to the wallet that created
          the market, fees included. While the Fair Guess server runs, this takes a few minutes after the
          close.
        </p>
        <p>
          The list Markets in the <Link href="/positions?list=markets">portfolio</Link> shows every market
          that the wallet created, with its volume, its pool, and what came back from it. Until all traders
          are paid, the return is not known and the list shows a dash.
        </p>
        <p>
          If the market has no valid result, every trader gets back what they paid, fees included. The creator
          gets the whole pool back and earns nothing. This can happen with currencies when their price stands
          still for 12 hours. <Link href="/docs/results#refunds">Results and refunds</Link> lists the cases.
        </p>
      </>
    ),
  },
  {
    id: "by-hand",
    title: "If nothing happens after the close",
    content: (
      <>
        <p>
          The server does the last steps by itself. If it is offline, the list Markets in the portfolio shows
          a button for the next step. Every step is one transaction from the connected wallet.
        </p>
        <DocsSteps steps={FINISH} />
        <p>
          If the price stood still, the market cannot be settled. Settle market then says so, and the button
          Refund market appears below it. The same button appears when there is still no result one hour after
          the close.
        </p>
      </>
    ),
  },
  {
    id: "limits",
    title: "Costs and limits",
    content: (
      <>
        <p>
          Stellar charges a network fee in test XLM. For a market from the page it is about 0.1 to 0.2 XLM. A
          program that calls the contract can set a result up to 90 days away. That can cost much more,
          because the creator then pays to keep the contract on Stellar for longer. On December 28, 2026, it
          was about 8 XLM for 45 days, 19 for 60 days and 40 for 90 days.
        </p>
        <ul>
          <li>A market cannot be changed or cancelled after it was created.</li>
          <li>The money of the pool cannot be taken out before the result.</li>
          <li>The market carries the label “Community” on its card and on its page.</li>
          <li>
            The list of markets shows the 10 newest open markets of each creator. Results shows only markets
            that Fair Guess created. The portfolio has all of them.
          </li>
          <li>
            <Link href="/docs/bill-protection">Bill protection</Link> uses only the markets that Fair Guess
            created itself.
          </li>
        </ul>
        <Callout isWarning>
          The contract has not been audited, and all money in it is test money without value.
        </Callout>
      </>
    ),
  },
];

export default function CreateMarketPage() {
  return (
    <DocsPage
      path={PATH}
      lead="Anyone with a wallet can create a market on a price. Its creator supplies the pool, earns the fees, and gets back what the winners leave."
      parts={PARTS}
    />
  );
}
