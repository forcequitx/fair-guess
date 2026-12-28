import { Article } from "@/components/docs/Article";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/terms",
  title: "Terms",
  description: "What Fair Guess is, what it charges, how results are decided and which risks apply.",
});

const PARTS = [
  {
    id: "service",
    title: "The service",
    content: (
      <p>
        Fair Guess is a demonstration on Stellar testnet. All money in it is test money, which has no value
        and cannot be exchanged for real money. The service is not insurance, a bank, a broker or financial
        advice, and it is not a basis for real payments.
      </p>
    ),
  },
  {
    id: "fees",
    title: "Fees",
    content: (
      <p>
        A trade costs 1% of the price of the shares, when buying and when selling, in test USDC. The fee goes
        to the account that created the market. No real money is charged.
      </p>
    ),
  },
  {
    id: "creating",
    title: "Creating a market",
    content: (
      <>
        <p>
          Anyone can create a market on a price. The account that creates it puts in the liquidity pool, which
          pays the traders who win. The creator can lose the whole pool, but never more. What is left comes
          back with the fees once every trader is paid. If the market is refunded, the whole pool comes back
          without fees.
        </p>
        <p>
          A market cannot be changed or cancelled after it was created. The site labels it “Community”,
          because Fair Guess did not create it and does not supply its pool.
        </p>
      </>
    ),
  },
  {
    id: "results",
    title: "Results",
    content: (
      <>
        <p>
          In a price market, the contract reads the result from Reflector. In an event market, the Fair Guess
          server copies the result from Polymarket. Fair Guess also supplies the liquidity pools of event
          markets, so these rely on Fair Guess copying the result correctly.
        </p>
        <p>
          A result cannot be changed once it is in the contract. Without a valid result, everyone gets back
          what they paid, fees included, and no profit from earlier sales is paid.
        </p>
      </>
    ),
  },
  {
    id: "risks",
    title: "Risks",
    content: (
      <p>
        Shares that do not win pay nothing, so a trader can lose everything that was paid for them. The profit
        of an early sale is paid with the result. The contract has not been audited, and nobody can change it
        or withdraw money from it on behalf of a user. The testnet can be reset at any time, which removes
        everything in it.
      </p>
    ),
  },
  {
    id: "wallets",
    title: "Wallets",
    content: (
      <p>
        Each user is responsible for what their wallet signs. A test wallet exists only in the browser that
        created it. It cannot be recovered after it is deleted or after the data of this site is cleared.
      </p>
    ),
  },
  {
    id: "availability",
    title: "Availability and acceptable use",
    content: (
      <p>
        The service is provided as it is. It can be incorrect, slow or offline, and it can end at any time.
        Attacking the service, overloading it or using it to mislead others is not permitted.
      </p>
    ),
  },
];

export default function TermsPage() {
  return <Article title="Terms" lead="Last updated on December 28, 2026." parts={PARTS} />;
}
