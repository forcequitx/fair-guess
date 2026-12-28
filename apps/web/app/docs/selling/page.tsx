import Link from "next/link";

import { DocsPage } from "@/components/docs/DocsPage";
import { DocsSteps } from "@/components/docs/DocsSteps";
import { docsMetadata } from "@/lib/docs-pages";

const PATH = "/docs/selling";

export const metadata = docsMetadata(PATH);

const STEPS = [
  {
    title: "Open the market",
    text: (
      <>
        Select the market in the <Link href="/positions">portfolio</Link>. Its page shows the shares in the
        box Position, which opens and closes with a click.
      </>
    ),
  },
  {
    title: "Select Sell",
    text: "The ticket switches to selling, with the same ranges.",
  },
  {
    title: "Enter the number of shares",
    text: "Select 25%, 50% or Max, or type a number. The ticket shows what the sale brings.",
  },
  {
    title: "Place the sale",
    text: "Select the Sell button, which names the range, and approve the transaction. The money arrives with it.",
  },
];

const PARTS = [
  { id: "steps", title: "Sell shares", content: <DocsSteps steps={STEPS} /> },
  {
    id: "money",
    title: "When the money arrives",
    content: (
      <>
        <p>
          A sale first returns the money that the trader paid into the market. That part arrives at once. If
          the sales bring more than that, the profit stays in the market and is paid together with the result.
        </p>
        <p>
          For example, a trader pays $50 for shares and later sells them for $80. $50 arrives at once and $30
          after the result. The ticket shows both amounts before the sale.
        </p>
        <p>
          The reason is the refund. A market without a valid result returns to everyone what they paid, and
          this only works if no profit has left the market before. In a refunded market, the waiting $30 is
          not paid.
        </p>
      </>
    ),
  },
  {
    id: "price",
    title: "What a sale brings",
    content: (
      <p>
        A sale starts at the current chance and lowers it while it is filled, so the average price is a little
        lower. The fee is 1%. If the chance has fallen since the purchase, the sale brings less than was paid.
      </p>
    ),
  },
  {
    id: "deadline",
    title: "Until when it is possible",
    content: (
      <p>
        Trading stops for the last quarter of a market, and at least 5 minutes before a price market closes.
        The rules on each market page show the exact time. After it, the shares stay until the result.
      </p>
    ),
  },
];

export default function SellingPage() {
  return (
    <DocsPage
      path={PATH}
      lead="While a market is open for trading, shares can be sold back to the pool at the current price."
      parts={PARTS}
    />
  );
}
