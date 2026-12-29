import { Callout } from "@/components/docs/Callout";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { FORECAST_CALL, FORECAST_CLIENT } from "@/lib/code-samples";
import { docsMetadata } from "@/lib/docs-pages";
import { contractUrl } from "@/lib/explorer";
import { REPOSITORY_URL } from "@/lib/site";

const PATH = "/docs/forecasts-in-contracts";

const EXAMPLE_CONTRACT_ID = "CA6W3YTKSU3LIQQHPZZM5WHLLJTGDF3444LT5OTPC7XV6QZWGAJPHTA6";

export const metadata = docsMetadata(PATH);

const code = (name: string) => <code key={name}>{name}</code>;

const PARTS = [
  {
    id: "why",
    title: "What it is good for",
    content: (
      <p>
        A price feed says what a currency costs now. A forecast also says how far it may move until a date. A
        payroll contract can use it to set aside enough dollars for salaries in pesos, and a lending contract
        to ask for more security when the range of likely results is wide.
      </p>
    ),
  },
  {
    id: "read",
    title: "Read a forecast",
    content: (
      <>
        <p>The other contract describes the function it needs, and calls it with the number of a market.</p>
        <CodeBlock
          samples={[
            { name: "Interface", language: "rust", code: FORECAST_CLIENT },
            { name: "Call", language: "rust", code: FORECAST_CALL },
          ]}
        />
      </>
    ),
  },
  {
    id: "fields",
    title: "Fields of a forecast",
    content: (
      <DocsTable
        head={["Field", "Meaning"]}
        rows={[
          [code("chances"), "The chance of each range with 7 decimals"],
          [code("first_edge"), "The upper end of the first range with 14 decimals, or 0 for events"],
          [code("step"), "The width of every range between the first and the last, or 0 for events"],
          [code("inverted"), "True when the market follows units per dollar, such as pesos per dollar"],
          [code("closes_at"), "The time of the result"],
          [code("status"), "0 is open, 1 is settled, 2 is refunded"],
          [code("result"), "The winning range, valid only when settled"],
        ]}
      />
    ),
  },
  {
    id: "example",
    title: "A complete example",
    content: (
      <>
        <p>
          The folder <code>contracts/forecast-reader</code> of the{" "}
          <ExternalLink href={REPOSITORY_URL}>Fair Guess repository</ExternalLink> holds a small contract that
          is also <ExternalLink href={contractUrl(EXAMPLE_CONTRACT_ID)}>on testnet</ExternalLink>. It reads a
          peso market and answers how many dollars are enough for a bill in 50 and in 85 of 100 cases.
        </p>
        <Callout isWarning>
          A forecast follows the trades in the market, so a large trade can move it for a moment. A contract
          that moves money should not rely on a single read.
        </Callout>
      </>
    ),
  },
];

export default function ForecastsInContractsPage() {
  return (
    <DocsPage
      path={PATH}
      lead="Any contract on Stellar can read the live forecast of a market in the same transaction."
      parts={PARTS}
    />
  );
}
