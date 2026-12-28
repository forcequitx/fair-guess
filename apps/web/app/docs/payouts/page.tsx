import Link from "next/link";

import { DocsPage } from "@/components/docs/DocsPage";
import { ExampleChances } from "@/components/docs/ExampleChances";
import { Facts } from "@/components/ui/Facts";
import { docsMetadata } from "@/lib/docs-pages";
import { EXAMPLE_POOL, EXAMPLE_SPAN, examplePurchase } from "@/lib/example-market";
import { formatCents, formatChance, formatChange, formatMoney, formatWholeMoney } from "@/lib/format";

const PATH = "/docs/payouts";

export const metadata = docsMetadata(PATH);

const { chance, shares, fee, cost, gain } = examplePurchase();

const PARTS = [
  {
    id: "price",
    title: "What decides the price",
    content: (
      <>
        <p>
          The price of a share is the chance of its ranges. A range with a chance of 14% costs 14 cents a
          share, and one with a chance of 41% costs 41 cents.
        </p>
        <p>
          A purchase raises the price while it is filled, so the average price is a little higher than the
          first one. A large pool moves less than a small one. Towards the close, the pool gets smaller, and
          the same trade moves the price more.
        </p>
      </>
    ),
  },
  {
    id: "example",
    title: "One trade with every number",
    content: (
      <>
        <p>
          A market follows pesos per dollar for one month. It opened at 20 pesos, with a pool of{" "}
          {formatWholeMoney(EXAMPLE_POOL)}. A trader expects a result from 19 up to 20 and buys that range for{" "}
          {formatWholeMoney(cost)}.
        </p>
        <ExampleChances span={EXAMPLE_SPAN} />
        <Facts
          facts={[
            { name: "Chance before the trade", value: formatChance(chance) },
            { name: "Average price of a share", value: formatCents((cost - fee) / shares) },
            { name: "Shares", value: shares.toFixed(2) },
            { name: "Fee, 1%", value: formatMoney(fee) },
            { name: "Total paid", value: formatMoney(cost) },
          ]}
        />
        <table>
          <thead>
            <tr>
              <th scope="col">Pesos per dollar</th>
              <th scope="col">Payout</th>
              <th scope="col">Gain or loss</th>
            </tr>
          </thead>
          <tbody>
            {[
              { result: "18.90", isInside: false },
              { result: "19.00", isInside: true },
              { result: "19.99", isInside: true },
              { result: "20.00", isInside: false },
            ].map(({ result, isInside }) => (
              <tr key={result}>
                <th scope="row">{result}</th>
                <td>{formatMoney(isInside ? shares : 0)}</td>
                <td>{formatChange(isInside ? gain : -cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>A range includes its lower end and not its upper end, so 20.00 belongs to the next range.</p>
      </>
    ),
  },
  {
    id: "maximum-loss",
    title: "Why the loss is limited",
    content: (
      <p>
        A trader pays for the shares when buying them and can never owe more. The contract always holds enough
        money to pay every winner, whichever range wins.
      </p>
    ),
  },
  {
    id: "delivery",
    title: "How a payout arrives",
    content: (
      <p>
        Payouts are sent to the wallet shortly after the result. If the payout service is offline, the
        position in the <Link href="/positions">portfolio</Link> shows a Collect button instead. A price
        market may still need its result first, and the button Settle market on its page reads it. The payout
        goes to the same wallet in both cases.
      </p>
    ),
  },
];

export default function PayoutsPage() {
  return (
    <DocsPage
      path={PATH}
      lead="The price of a share is its chance of winning. A winning share pays $1, and any other share pays nothing."
      parts={PARTS}
    />
  );
}
