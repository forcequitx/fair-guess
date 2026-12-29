import Link from "next/link";

import { BillChart } from "@/components/docs/BillChart";
import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { billRows } from "@/lib/bill-form";
import { docsMetadata } from "@/lib/docs-pages";
import { EXAMPLE_BILL, EXAMPLE_BILL_BUDGET, EXAMPLE_SOURCE, exampleBillPlan } from "@/lib/example-market";
import { formatWholeMoney } from "@/lib/format";
import { formatEdge } from "@/lib/market-text";

const PATH = "/docs/bill-protection";

export const metadata = docsMetadata(PATH);

const RATES = [18, 19, 20, 21];

const { trade, mostCost, lowestRate } = exampleBillPlan();
const rows = billRows(EXAMPLE_SOURCE, EXAMPLE_BILL, trade);
const most = formatWholeMoney(mostCost);
const lowest = formatEdge(EXAMPLE_SOURCE, lowestRate);

const PARTS = [
  {
    id: "problem",
    title: "The problem",
    content: (
      <p>
        Ana&apos;s company in the United States owes 400,000 pesos in one month. At 20 pesos per dollar the
        bill costs $20,000. If the peso gains value, fewer pesos fit in a dollar, and the same bill costs
        more.
      </p>
    ),
  },
  {
    id: "trade",
    title: "What the trade does",
    content: (
      <>
        <p>
          The <Link href="/protect">bill protection page</Link> takes the amount, the payment date and a
          budget. It then buys shares of every range where the bill would become expensive, and more of them
          where it would cost more. If the rate ends in one of these ranges, the payout covers the extra cost.
        </p>
        <p>
          With a budget of {formatWholeMoney(EXAMPLE_BILL_BUDGET)}, the bill never costs more than {most} in
          total, as long as the rate ends at {lowest} pesos per dollar or higher.
        </p>
        <BillChart source={EXAMPLE_SOURCE} rows={rows} />
        <p>
          Shares that the wallet already holds in the same market count for the bill on the page. For several
          bills in one currency, enter their sum, because each share pays only once.
        </p>
      </>
    ),
  },
  {
    id: "numbers",
    title: "The numbers",
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th scope="col">Pesos per dollar</th>
              <th scope="col">Without protection</th>
              <th scope="col">With protection</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .filter(({ rate }) => RATES.includes(rate))
              .map((row) => (
                <tr key={row.rate}>
                  <th scope="row">{row.rate}</th>
                  <td>{formatWholeMoney(row.without)}</td>
                  <td>{formatWholeMoney(row.with)}</td>
                </tr>
              ))}
          </tbody>
        </table>
        <Callout>
          Protection has a price. If the peso does not gain value, the bill costs{" "}
          {formatWholeMoney(EXAMPLE_BILL_BUDGET)} more than without it. If the rate falls below {lowest}, the
          bill can cost more than {most}.
        </Callout>
      </>
    ),
  },
  {
    id: "date",
    title: "The payment date",
    content: (
      <p>
        Among the markets that Fair Guess created itself, the page uses the last one that closes on or before
        the payment date. If it closes earlier, changes of the rate after that are not covered. Protection is
        available for bills in Mexican pesos and Brazilian reais.
      </p>
    ),
  },
  {
    id: "refund",
    title: "If the market has no result",
    content: (
      <p>
        Then the money for the protection comes back in full, and the bill is not covered.{" "}
        <Link href="/docs/results#refunds">Results and refunds</Link> lists the cases.
      </p>
    ),
  },
];

export default function BillProtectionPage() {
  return (
    <DocsPage
      path={PATH}
      lead="A bill in another currency has an uncertain cost in dollars. One trade can put a limit on it."
      parts={PARTS}
    />
  );
}
