import { Callout } from "@/components/docs/Callout";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import { ExternalLink } from "@/components/ui/ExternalLink";
import {
  KIT_BILL,
  KIT_CREATE,
  KIT_ESTIMATE,
  KIT_INSTALL,
  KIT_READ,
  KIT_SEND,
  KIT_SETUP,
} from "@/lib/code-samples";
import { docsMetadata } from "@/lib/docs-pages";
import { REPOSITORY_URL } from "@/lib/site";

const PATH = "/docs/kit";

export const metadata = docsMetadata(PATH);

const code = (name: string) => <code key={name}>{name}</code>;

const PARTS = [
  {
    id: "install",
    title: "Get the kit",
    content: (
      <>
        <p>
          The kit is not on npm. The <ExternalLink href={REPOSITORY_URL}>Fair Guess repository</ExternalLink>{" "}
          holds it in the folder <code>packages/kit</code>. With Node.js 24.12 or newer, these commands
          download it and link it to a new project.
        </p>
        <CodeBlock samples={[{ name: "Terminal", language: "shell", code: KIT_INSTALL }]} />
        <p>
          The project uses the files in the folder of the repository, so that folder must stay. A sample is
          saved as a file, such as <code>chain.ts</code>, and runs with <code>node chain.ts</code>. To check
          the types, <code>tsconfig.json</code> needs <code>allowImportingTsExtensions</code> and{" "}
          <code>noEmit</code>.
        </p>
      </>
    ),
  },
  {
    id: "setup",
    title: "Set up the connection",
    content: (
      <>
        <p>
          The app, the keeper and the tests use the same package, <code>@fair-guess/kit</code>. Every function
          is imported from the file it belongs to.
        </p>
        <CodeBlock samples={[{ name: "chain.ts", language: "typescript", code: KIT_SETUP }]} />
      </>
    ),
  },
  {
    id: "read",
    title: "Read markets and positions",
    content: (
      <>
        <CodeBlock samples={[{ name: "read.ts", language: "typescript", code: KIT_READ }]} />
        <p>
          Markets have the numbers 1 to <code>readMarketCount(chain)</code>. Markets that the network has
          archived are left out of the answer.
        </p>
      </>
    ),
  },
  {
    id: "trade",
    title: "Trade",
    parts: [
      {
        id: "estimate",
        title: "Work out a price",
        content: (
          <>
            <p>
              <code>buy</code> and <code>sell</code> calculate a trade without the network, with the same
              formula as the contract.
            </p>
            <CodeBlock samples={[{ name: "estimate.ts", language: "typescript", code: KIT_ESTIMATE }]} />
          </>
        ),
      },
      {
        id: "send",
        title: "Sign and send",
        content: (
          <>
            <p>
              <code>send</code> builds the transaction, tries it out, asks the wallet for a signature and
              waits until the result is certain. <code>costLimit</code> takes what the trade will cost a
              minute later, because the pool gets shallower with time. For other trades it adds 0.5%, or 2% in
              a market of an hour or less.
            </p>
            <CodeBlock samples={[{ name: "send.ts", language: "typescript", code: KIT_SEND }]} />
            <Callout isWarning>
              An error of the kind <code>unconfirmed</code> means that the transaction may still arrive.
              Sending the trade again could buy twice.
            </Callout>
          </>
        ),
      },
    ],
  },
  {
    id: "create",
    title: "Create a market",
    content: (
      <>
        <p>
          <code>openingAround</code> cuts round ranges around the latest rate and gives each one a first
          chance. <code>usualSpread</code> says how far the price normally moves until the close, in percent.
          The account that signs pays the pool.
        </p>
        <CodeBlock samples={[{ name: "create.ts", language: "typescript", code: KIT_CREATE }]} />
        <p>
          The close must be a multiple of <code>PRICE_INTERVAL</code>, because Reflector publishes a price
          every five minutes. For a currency, <code>workdayClose</code> gives a time at which its price
          usually moves.
        </p>
      </>
    ),
  },
  {
    id: "bill",
    title: "Plan the protection of a bill",
    content: (
      <>
        <p>
          <code>planBill</code> finds the lowest limit that a budget can put on a bill of, for example,
          400,000 pesos.
        </p>
        <CodeBlock samples={[{ name: "bill.ts", language: "typescript", code: KIT_BILL }]} />
      </>
    ),
  },
  {
    id: "modules",
    title: "Main modules",
    content: (
      <DocsTable
        head={["Module", "What it holds"]}
        rows={[
          [code("addresses"), "The addresses of testnet, of USDC and of Reflector"],
          [code("network"), "The connection to the contract"],
          [code("read"), "Markets, positions, traders and quotes"],
          [code("balances"), "The XLM and USDC of an account"],
          [code("market"), "The types of a market, and stageOf"],
          [code("trade"), "Estimates of purchases and sales"],
          [code("pool"), "The price formula by itself"],
          [code("bill"), "Bill protection"],
          [
            code("price-asset"),
            "The coins and currencies, how far each usually moves, and when currencies close",
          ],
          [code("price-market"), "The limits of a price market, and when its trading stops"],
          [code("opening"), "When the next markets open, and how long a market counts as new"],
          [code("ranges"), "The ranges and opening chances of a new market"],
          [code("operation"), "One call for each function of the contract that changes something"],
          [code("send"), "Signing, sending and waiting for the result"],
          [code("event"), "What changed in each ledger, from the events of the contract"],
          [code("feed"), "The latest Reflector price"],
          [code("test-money"), "Free test XLM and the swap for test USDC"],
          [code("units"), "Conversion between dollars and contract units"],
        ]}
      />
    ),
  },
];

export default function KitPage() {
  return (
    <DocsPage
      path={PATH}
      lead="The kit reads the contract, works out prices, sends trades and creates markets. It needs no React and runs in Node.js and in the browser."
      parts={PARTS}
    />
  );
}
