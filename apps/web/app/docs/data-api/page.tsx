import { Callout } from "@/components/docs/Callout";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import {
  API_ANSWER,
  API_CREATED,
  API_CREATED_REQUEST,
  API_EVENTS,
  API_NEXT_PAGE,
  API_PROBLEM,
  API_REQUEST,
  API_STREAM,
  API_STREAM_ANSWER,
} from "@/lib/code-samples";
import { docsMetadata } from "@/lib/docs-pages";

const PATH = "/docs/data-api";

export const metadata = docsMetadata(PATH);

const code = (name: string) => <code key={name}>{name}</code>;

const PARTS = [
  {
    id: "request",
    title: "A first request",
    content: (
      <>
        <CodeBlock
          samples={[
            { name: "Request", language: "shell", code: API_REQUEST },
            { name: "Answer", language: "json", code: API_ANSWER },
          ]}
        />
        <p>
          Requests use <code>GET</code> and need no key. The pages of any website can send them too. The
          chances and the rates are shortened in this answer.
        </p>
      </>
    ),
  },
  {
    id: "endpoints",
    title: "Endpoints",
    content: (
      <DocsTable
        head={["Address after /api", "Returns"]}
        rows={[
          [
            code("/markets"),
            <>
              Up to 500 markets without a result: first those that Fair Guess created, then the 10 newest of
              each other creator. <code>isComplete</code> says whether these are all.
            </>,
          ],
          [code("/markets/{id}"), "One market, with or without a result"],
          [code("/markets/{id}/events"), "The opening, the trades, the end and the payouts of one market"],
          [
            code("/results"),
            <>
              Markets that ended, the latest closing time first. <code>kind</code> can be crypto, currencies
              or events. Together with it, <code>timeframe</code> can be 5m, 10m, 15m, 1h, 1d, 1w, 2w or 1mo.
              With <code>by=fair-guess</code>, the markets of other creators are left out.
            </>,
          ],
          [code("/traders/{address}/positions"), "What one account has or had, each with its market"],
          [code("/traders/{address}/events"), "The trades and payouts of one account"],
          [
            code("/creators/{address}/markets"),
            "The markets that one account created, each with what came back from its pool",
          ],
          [code("/trades"), "The trades of all markets"],
          [code("/stream"), "Every change at the moment it happens"],
          [
            code("/changes"),
            <>
              Every change after <code>since</code>, for programs that cannot use the stream.{" "}
              <code>isReset</code> means the same as the event <code>reset</code>, and{" "}
              <code>secondsBehind</code> the same as in <code>/health</code>.
            </>,
          ],
          [code("/health"), "How many seconds the copy is behind the network"],
        ]}
      />
    ),
  },
  {
    id: "values",
    title: "Markets and prices",
    content: (
      <>
        <p>
          A market has the same fields as in the contract. Money is text and counts units of USDC with 7
          decimals, so <code>&quot;10000000&quot;</code> is $1. Chances go from 0 to 1.
        </p>
        <p>
          <code>rates</code> has the latest price of every asset at Reflector, with its Unix time.{" "}
          <code>change</code> grows with every change of any market. Of two answers with the same market, the
          one with the higher number is newer.
        </p>
      </>
    ),
  },
  {
    id: "created-markets",
    title: "Markets of a creator",
    content: (
      <>
        <CodeBlock
          samples={[
            { name: "Request", language: "shell", code: API_CREATED_REQUEST },
            { name: "Answer", language: "json", code: API_CREATED },
          ]}
        />
        <p>
          <code>backing</code> is the money that the creator put into the pool. <code>pool_return</code> has
          the amount that came back, with the fees, and its transaction. It is <code>null</code> until then.
          If the API missed that payment, it stays <code>null</code>, and only <code>vault</code> shows{" "}
          <code>&quot;0&quot;</code> after the end of the market.
        </p>
      </>
    ),
  },
  {
    id: "stream",
    title: "Live changes",
    content: (
      <>
        <CodeBlock
          samples={[
            { name: "Browser", language: "typescript", code: API_STREAM },
            { name: "Message", language: "json", code: API_STREAM_ANSWER },
          ]}
        />
        <p>
          The stream uses server-sent events. <code>since</code> is the <code>change</code> of an earlier
          answer, and the first message has every market that changed after it. Later messages follow each
          ledger that changed something, and their <code>id</code> is the new <code>change</code>.
        </p>
        <DocsTable
          head={["Event", "Meaning"]}
          rows={[
            [
              code("message"),
              "The markets that changed, the accounts whose positions changed, and new prices",
            ],
            [
              code("alive"),
              <>
                Sent at the start and every 20 seconds, so that a dead connection can be noticed.{" "}
                <code>secondsBehind</code> says how old the copy is.
              </>,
            ],
            [
              code("reset"),
              <>
                Too much has changed to send, or <code>since</code> is higher than the latest change. The
                markets have to be read again.
              </>,
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "event",
    title: "Fields of an event",
    content: (
      <>
        <CodeBlock samples={[{ name: "Answer", language: "json", code: API_EVENTS }]} />
        <DocsTable
          head={["Field", "Meaning"]}
          rows={[
            [code("id"), "Unique and in order of time"],
            [code("market_id"), "The number of the market"],
            [code("type"), "opened, traded, finished or claimed"],
            [code("time"), "Unix time in seconds, UTC"],
            [code("hash"), "The transaction on Stellar"],
            [code("trader"), "The account, or null"],
            [code("chances"), "The chance of each range after the event, from 0 to 1, or null"],
            [code("orders"), "The ranges and shares of a trade, or null. Sales are negative."],
            [
              code("amount"),
              "The cost of a trade with its fee, a payout, or null. It counts units of USDC with 7 decimals, and sales are negative.",
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "pages",
    title: "Pages",
    content: (
      <>
        <p>
          Lists start with the newest entry. <code>limit</code> sets how many come at once, and is 20 without
          it. Events allow up to 1000. Results, positions and the markets of a creator allow up to 100. The
          answer names the start of the next page in <code>next</code>, which goes into <code>before</code>.
          At the end of the list, <code>next</code> is <code>null</code>.
        </p>
        <CodeBlock samples={[{ name: "Next page", language: "shell", code: API_NEXT_PAGE }]} />
      </>
    ),
  },
  {
    id: "errors",
    title: "Limits and errors",
    content: (
      <>
        <p>
          One IP address can send 600 requests per minute and keep 200 streams open. After that, the answer
          has the status 429, or 503 for a stream, and the header <code>Retry-After</code> says how many
          seconds to wait. Errors follow the standard RFC 9457.
        </p>
        <CodeBlock samples={[{ name: "Error", language: "json", code: API_PROBLEM }]} />
        <Callout>
          The API is a copy of the contract, a few seconds behind it. The contract itself is the source of
          truth, and the final price of a trade always comes from there.
        </Callout>
      </>
    ),
  },
];

export default function DataApiPage() {
  return (
    <DocsPage
      path={PATH}
      lead="Every market, price, trade and result of Fair Guess as JSON, and a stream that sends each change at once."
      parts={PARTS}
    />
  );
}
