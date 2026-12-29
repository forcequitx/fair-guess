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
const costToday = EXAMPLE_BILL / EXAMPLE_SOURCE.opening_rate;
const budget = formatWholeMoney(EXAMPLE_BILL_BUDGET);
const most = formatWholeMoney(mostCost);
const today = formatWholeMoney(costToday);
const lowest = formatEdge(EXAMPLE_SOURCE, lowestRate);
/** What the shares pay below the first edge, less their price. */
const savedAtLowest = formatWholeMoney((trade.shares[0] ?? 0) - trade.spent);
/** The upper end of the last range that pays more than the protection costs. */
const worthBelow = formatEdge(
  EXAMPLE_SOURCE,
  Math.max(...rows.filter((row) => row.with < row.without).map(({ rate }) => rate)) + EXAMPLE_SOURCE.step,
);

/** Works with whole dollars, so that it matches the two costs beside it. */
function differenceText(without: number, withProtection: number): string {
  const saved = Math.round(without) - Math.round(withProtection);
  return `${formatWholeMoney(Math.abs(saved))} ${saved > 0 ? "less" : "more"}`;
}

const PARTS = [
  {
    id: "problem",
    title: "The problem",
    content: (
      <p>
        Ana&apos;s company in the United States owes 400,000 pesos in one month. At 20 pesos per dollar the
        bill costs {today}. If the peso gains value, fewer pesos fit in a dollar, and the same bill costs
        more. At 18 pesos per dollar it costs {formatWholeMoney(EXAMPLE_BILL / 18)}.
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
          where it would cost more. If the rate ends in one of these ranges, the payout covers the extra cost
          above a limit.
        </p>
        <p>
          With a budget of {budget}, the bill never costs more than {most} in total, as long as the rate ends
          at {lowest} pesos per dollar or higher.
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
    title: "What Ana pays in the end",
    content: (
      <>
        <p>The costs with protection include the {budget}.</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Pesos per dollar</th>
              <th scope="col">Without protection</th>
              <th scope="col">With protection</th>
              <th scope="col">Ana pays</th>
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
                  <td>{differenceText(row.without, row.with)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </>
    ),
  },
  {
    id: "benefit",
    title: "How it helps",
    content: (
      <>
        <ul>
          <li>
            <strong>If the rate moves against Ana, she loses less.</strong> The bill gets more expensive, but
            the shares pay out. Even at {lowest} pesos per dollar, it costs only{" "}
            {formatWholeMoney(mostCost - costToday)} more than the {today} of today.
          </li>
          <li>
            <strong>If the rate moves in her favor, she still benefits.</strong> The bill gets cheaper, and
            only the price of the protection is lost.
          </li>
          <li>
            <strong>If the rate falls below {lowest}, the protection still pays.</strong> The bill can then
            cost more than {most}, but it stays {savedAtLowest} cheaper than without protection.
          </li>
        </ul>
        <Callout>
          Protection has a price. It can cost up to {budget}, and never more. In this example it pays for
          itself when the rate ends below {worthBelow}.
        </Callout>
      </>
    ),
  },
  {
    id: "date",
    title: "The payment date",
    content: (
      <>
        <p>
          Among the markets that Fair Guess created itself, the page uses the last one that closes on or
          before the payment date. If it closes earlier, changes of the rate after that are not covered.
          Protection is available for bills in Mexican pesos and Brazilian reais.
        </p>
        <p>
          The numbers count on the pesos being bought at the rate that decides the market. A bank can use
          another rate, and the difference is not covered.
        </p>
      </>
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
      lead="A bill in another currency has an uncertain cost in dollars. If the rate moves against the payer, one trade makes the loss smaller."
      parts={PARTS}
    />
  );
}
