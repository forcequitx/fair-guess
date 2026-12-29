import { Callout } from "@/components/docs/Callout";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import { FunctionName } from "@/components/docs/FunctionName";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { QUOTE_WITH_CLI } from "@/lib/code-samples";
import { docsMetadata } from "@/lib/docs-pages";
import { contractUrl } from "@/lib/explorer";
import { CONTRACT_ID } from "@/lib/stellar/config";

const PATH = "/docs/contract";

export const metadata = docsMetadata(PATH);

const named = (name: string) => <FunctionName key={name}>{name}</FunctionName>;

const PARTS = [
  {
    id: "address",
    title: "Address",
    content: (
      <>
        <p>
          Every market, trade and payout in the app goes through one public contract on Stellar testnet.
          Anyone can read it, trade with it and create price markets in it directly.
        </p>
        <p>
          <code>{CONTRACT_ID}</code>
        </p>
        <p>
          <ExternalLink href={contractUrl(CONTRACT_ID)}>View the contract on Stellar Expert</ExternalLink>
        </p>
      </>
    ),
  },
  {
    id: "functions",
    title: "Functions",
    parts: [
      {
        id: "actions",
        title: "Actions",
        content: (
          <>
            <p>The resolver is the Fair Guess server, which copies results from Polymarket.</p>
            <DocsTable
              head={["Function", "Who", "What it does"]}
              rows={[
                [
                  named("create_price_markets"),
                  "Anyone",
                  "Creates one or several markets on Reflector prices, supplies their pools and returns their numbers. The page Create a market uses it.",
                ],
                [
                  named("create_event_market"),
                  "Resolver",
                  "Creates a market on a Polymarket question, with its ranges and close to its odds.",
                ],
                [named("trade"), "Anyone", "Buys or sells shares of any ranges, all in one transaction."],
                [named("settle"), "Anyone", "Settles a closed price market from the price feed."],
                [
                  named("settle_many"),
                  "Anyone",
                  "Settles several closed price markets, and skips those that have no valid result yet.",
                ],
                [named("settle_event"), "Resolver", "Settles a closed event market with one of its ranges."],
                [
                  named("void"),
                  "Anyone",
                  "Refunds a market without a valid result. For an event, only the resolver can in the first 21 days.",
                ],
                [
                  named("void_many"),
                  "Anyone",
                  "Refunds several price markets, and skips those that cannot be refunded.",
                ],
                [named("claim"), "Anyone", "Sends a payout to the trader it belongs to."],
                [
                  named("claim_many"),
                  "Anyone",
                  "Sends the payouts of several traders of one market, and skips those that were already paid.",
                ],
                [
                  named("withdraw_pool"),
                  "Anyone",
                  "Returns the rest of the pool and the fees to the account that created the market, once every position is paid. In a market without traders, the settlement or the refund already does it.",
                ],
              ]}
            />
          </>
        ),
      },
      {
        id: "reads",
        title: "Reads",
        content: (
          <DocsTable
            head={["Function", "What it returns"]}
            rows={[
              [named("forecast"), "The chance of every range, also for other contracts."],
              [named("quote"), "What a trade would cost right now."],
              [named("market"), "The state of a market."],
              [named("source"), "Its question and where the result comes from."],
              [named("market_count"), "How many markets exist. They are numbered from 1."],
              [named("position"), "The shares of a trader, and what was paid for them."],
              [named("traders"), "The traders of a market, 100 at a time."],
              [named("settings"), "The addresses of USDC, the price feeds and the resolver."],
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "trade",
    title: "How a trade is protected",
    content: (
      <>
        <p>
          <code>trade</code> takes a list of orders. Each one names the first and the last range and a number
          of shares, which is negative for a sale. Either all orders succeed or none.
        </p>
        <ul>
          <li>
            <code>max_cost</code> is the most that the shares and the fee may cost. If the price has risen
            above it, the contract refuses the trade.
          </li>
          <li>
            <code>expires_at</code> is the time after which the trade is refused.
          </li>
        </ul>
        <p>
          The contract collects <code>max_cost</code> and returns what is above the price in the same
          transaction, so the account must hold that amount.
        </p>
        <CodeBlock samples={[{ name: "Quote", language: "shell", code: QUOTE_WITH_CLI }]} />
      </>
    ),
  },
  {
    id: "money",
    title: "Why the contract can always pay",
    content: (
      <>
        <p>
          The account that creates a market pays in the largest loss the pool can have. Together with the
          money of the traders, this covers the payout of every range, whichever one wins. The profit of an
          early sale stays in the contract until the result, so that a refund can always return to everyone
          what they paid.
        </p>
        <Callout isWarning>
          The contract cannot be changed after it was put on the network, and it has not been audited.
        </Callout>
      </>
    ),
  },
];

export default function ContractPage() {
  return (
    <DocsPage
      path={PATH}
      lead="One contract holds the money of all markets and applies every rule. The app only reads it and prepares transactions for it."
      parts={PARTS}
    />
  );
}
