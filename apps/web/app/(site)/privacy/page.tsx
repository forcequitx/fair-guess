import { Article } from "@/components/docs/Article";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy",
  description: "Which data stays in the browser, what is public, and which services receive requests.",
});

const PARTS = [
  {
    id: "overview",
    title: "Overview",
    content: (
      <p>
        Fair Guess has no accounts, no cookies, no advertising and no visitor statistics. It never asks for a
        name or an email address.
      </p>
    ),
  },
  {
    id: "browser",
    title: "Data that stays in the browser",
    content: (
      <>
        <ul>
          <li>The choice between the light and the dark theme.</li>
          <li>
            The name and the address of the connected wallet, so that the next visit can connect it again.
          </li>
          <li>Which wallets were chosen before. This list stays after disconnecting.</li>
          <li>
            The key of a test wallet. It works only on testnet and never leaves the browser. The address of a
            test wallet must not receive real money.
          </li>
          <li>The bill and the budget, as they are typed. They are not saved.</li>
        </ul>
        <p>Clearing the data of this site in the browser removes all of this.</p>
      </>
    ),
  },
  {
    id: "public",
    title: "Data that is public",
    content: (
      <p>
        Trades, payments and the creation of a market are transactions on Stellar. Anyone can see them
        together with the wallet address, and nobody can delete them. The size of a bill can be worked out
        from the trade that protects it.
      </p>
    ),
  },
  {
    id: "requests",
    title: "Services that receive requests",
    content: (
      <ul>
        <li>
          The Fair Guess server delivers the site, the markets and their trades, and keeps a connection open
          for live prices. It receives the IP address and, once a wallet is connected, its address to look up
          its positions and the markets that it created. To prevent overload, it counts the requests of each
          IP address for one minute and its open connections. These counts stay in memory and are never saved.
        </li>
        <li>
          The browser connects directly to services of the Stellar network: an RPC server to look up prices
          and to check and send transactions, Horizon for the balances and the test exchange, and Friendbot
          for test XLM. They receive the IP address and the wallet address. The RPC server also receives each
          planned trade to give its price, before anything is signed.
        </li>
        <li>
          The list of wallets loads its icons from stellar.creit.tech, uni.onekey-asset.com and scopuly.com
          when it opens. These sites receive the IP address. A connected wallet follows the rules of its
          maker.
        </li>
        <li>
          Links to Polymarket, stellar.expert and other sites open only when selected. The rules of those
          sites apply there.
        </li>
      </ul>
    ),
  },
];

export default function PrivacyPage() {
  return <Article title="Privacy" lead="Last updated on December 28, 2026." parts={PARTS} />;
}
