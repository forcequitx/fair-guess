import { CRYPTO_FEED, CURRENCY_FEED } from "@fair-guess/kit/addresses";

import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { docsMetadata } from "@/lib/docs-pages";
import { contractUrl } from "@/lib/explorer";

const PATH = "/docs/results";

export const metadata = docsMetadata(PATH);

const PARTS = [
  {
    id: "prices",
    title: "Prices and exchange rates",
    content: (
      <>
        <p>
          The contract reads prices directly from Reflector, a price service on Stellar that publishes one
          every five minutes. A short market follows the price at its close. A longer one takes the last
          prices up to the close and sorts them by size. It uses the middle one of 3, and the average of the
          two in the middle of 12, so one wrong price cannot decide it. The range that holds this price wins.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Length of the market</th>
              <th scope="col">Prices used</th>
              <th scope="col">Time they cover</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Shorter than 30 minutes</th>
              <td>1</td>
              <td>The close</td>
            </tr>
            <tr>
              <th scope="row">30 minutes to a day</th>
              <td>3</td>
              <td>The last 10 minutes</td>
            </tr>
            <tr>
              <th scope="row">A day or longer</th>
              <td>12</td>
              <td>The last 55 minutes</td>
            </tr>
          </tbody>
        </table>
        <p>
          Anyone can start the settlement, and the result is always the same. This applies to every price
          market, whoever created it. Reflector keeps its prices for less than a day, so a market that nobody
          settles in that time is refunded.
        </p>
        <ul>
          <li>
            <ExternalLink href={contractUrl(CURRENCY_FEED)}>Reflector contract for currencies</ExternalLink>
          </li>
          <li>
            <ExternalLink href={contractUrl(CRYPTO_FEED)}>Reflector contract for crypto prices</ExternalLink>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "events",
    title: "Events",
    content: (
      <>
        <p>
          Questions and results come from Polymarket. The ranges of a market are the ranges of that question,
          and the Fair Guess server copies the winning one into the contract. Every market page links to the
          original question for comparison.
        </p>
        <Callout isWarning>This step relies on the Fair Guess server copying the result correctly.</Callout>
      </>
    ),
  },
  {
    id: "refunds",
    title: "Refunds",
    content: (
      <>
        <p>
          A refund returns to everyone exactly what they paid and did not get back yet, fees included. It is
          possible in four cases:
        </p>
        <ul>
          <li>A price is still missing one hour after the close.</li>
          <li>
            All prices used are the same, and so was the price when trading ended. In a long market, the price
            12 hours before the close takes the place of that one. The result would have been known too early.
          </li>
          <li>Reflector itself still fails seven days after the close.</li>
          <li>An event has no clear result.</li>
        </ul>
        <p>
          Anyone can start the refund of a price market. For an event, the Fair Guess server can start it
          after the close, and anyone can once 21 days have passed without a result.
        </p>
        <p>
          The pool goes back in full to the creator of the market. It earns no fees in a market that is
          refunded.
        </p>
      </>
    ),
  },
];

export default function ResultsPage() {
  return (
    <DocsPage
      path={PATH}
      lead="Every market names the source of its result before trading starts, and the source cannot be changed later."
      parts={PARTS}
    />
  );
}
