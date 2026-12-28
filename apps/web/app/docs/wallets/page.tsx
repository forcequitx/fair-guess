import Link from "next/link";

import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsSteps } from "@/components/docs/DocsSteps";
import { docsMetadata } from "@/lib/docs-pages";
import { SWAP_XLM } from "@/lib/stellar/config";

const PATH = "/docs/wallets";

export const metadata = docsMetadata(PATH);

const CONNECT = [
  {
    title: "Set the wallet to Testnet",
    text: "Most wallets start on the main network. The setting is usually called Network, and it must say Testnet.",
  },
  {
    title: "Select Connect",
    text: "The list starts with the wallets that are installed in this browser. Albedo, xBull and Ghostsig say “No install needed”, because they are websites that open in a window of their own. Every other wallet has a link to the site where it can be installed.",
  },
  {
    title: "Allow the connection",
    text: "The wallet asks whether Fair Guess may see the address. This gives no access to money.",
  },
  {
    title: "Add test money",
    text: (
      <>
        Select Add funds in the header, or in the portfolio on a phone, and then Swap {SWAP_XLM} test XLM for
        test USDC. An account that does not exist yet is created with free test XLM, and a part of it is
        swapped for test USDC.
      </>
    ),
  },
];

const PARTS = [
  {
    id: "test-wallet",
    title: "The test wallet",
    content: (
      <>
        <p>
          The test wallet is the fastest way to start. Select <b>Connect</b> at the top of the{" "}
          <Link href="/markets">markets page</Link>, then <b>Create a test wallet</b>. It is created in the
          browser and filled with free test money in about half a minute. It signs trades by itself, without a
          pop-up.
        </p>
        <Callout isWarning>
          The key of a test wallet is stored in this browser only. Clearing the data of this site removes the
          wallet for good. Never send real money to its address.
        </Callout>
      </>
    ),
  },
  {
    id: "stellar-wallets",
    title: "Other Stellar wallets",
    content: (
      <>
        <p>
          Fair Guess connects through Stellar Wallets Kit, so many wallets work in the same way. Albedo,
          xBull, Varial (formerly called Freighter), LOBSTR, Rabet, Hana and others are in the list.
        </p>
        <DocsSteps steps={CONNECT} />
        <Callout>
          Every signature is checked before a transaction is sent. A signature from another account, or for
          another network, is refused.
        </Callout>
      </>
    ),
  },
  {
    id: "money",
    title: "Test money",
    content: (
      <p>
        Markets use USDC, a token that follows the US dollar. On testnet it is a test version from Circle and
        has no value. Friendbot, a free service of Stellar, gives a new account 10,000 test XLM. Fair Guess
        swaps {SWAP_XLM} XLM at a time for test USDC on the exchange that is built into Stellar. The rate
        there changes, so the amount of USDC is not always the same. The rest of the XLM pays the network
        fees. The USDC pays for trades and for the pool of a{" "}
        <Link href="/docs/create-a-market">market that the wallet creates</Link>.
      </p>
    ),
  },
];

export default function WalletsPage() {
  return (
    <DocsPage
      path={PATH}
      lead="A wallet signs every trade and every new market. A test wallet needs no installation, and most Stellar wallets can be connected."
      parts={PARTS}
    />
  );
}
