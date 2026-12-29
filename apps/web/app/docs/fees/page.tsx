import Link from "next/link";

import { DocsPage } from "@/components/docs/DocsPage";
import { docsMetadata } from "@/lib/docs-pages";

const PATH = "/docs/fees";

export const metadata = docsMetadata(PATH);

const FEES = [
  {
    name: "Trade",
    amount: "1%",
    text: "Of the price of the shares, when buying and when selling.",
  },
  { name: "Payout", amount: "None", text: "The contract pays the full amount." },
  { name: "Refund", amount: "None", text: "Everyone gets back what they paid, trading fees included." },
  {
    name: "Network",
    amount: "Small",
    text: "Stellar charges a fee in test XLM for every transaction. It is higher for a new market with a result more than a month away.",
  },
];

const LIMITS = [
  { name: "Smallest trade", value: "$0.10" },
  { name: "Ranges in a market", value: "2 to 64" },
  { name: "End of trading", value: "At the latest after three quarters of the time until the close" },
  { name: "Length of a market", value: "8 minutes to 90 days" },
  { name: "Liquidity pool of a market", value: "$100 to $100,000 in test USDC" },
];

const PARTS = [
  {
    id: "fees",
    title: "Fees",
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Fee</th>
              <th scope="col">Details</th>
            </tr>
          </thead>
          <tbody>
            {FEES.map(({ name, amount, text }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{amount}</td>
                <td>{text}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          The trading fee stays in the liquidity pool and goes to the creator of the market with the rest of
          the pool, once every trader is paid. For the markets of Fair Guess, that is Fair Guess itself.{" "}
          <Link href="/docs/create-a-market#limits">Create a market</Link> gives the network fee of a new
          market.
        </p>
      </>
    ),
  },
  {
    id: "limits",
    title: "Limits",
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th scope="col">Limit</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {LIMITS.map(({ name, value }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          The site is a little stricter in two places. It takes purchases from $1, and the markets that
          visitors create on it run between 15 minutes and 1 month.
        </p>
        <p>
          Trading in a price market also ends at least 5 minutes before the close. A purchase cannot push any
          other range below a chance of one in a million, so a small pool may refuse a very large trade. If
          one range is already that low, the market refuses most trades until someone buys a little of it, and
          $1 is enough. <Link href="/docs/selling">Selling before the result</Link> explains when money from a
          sale arrives.
        </p>
      </>
    ),
  },
];

export default function FeesPage() {
  return (
    <DocsPage
      path={PATH}
      lead="A trade has one fee, and the ticket shows it before signing. The contract applies all limits in the table."
      parts={PARTS}
    />
  );
}
