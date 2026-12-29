import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import { docsMetadata } from "@/lib/docs-pages";

const PATH = "/docs/events-and-errors";

export const metadata = docsMetadata(PATH);

const code = (name: string) => <code key={name}>{name}</code>;

const PARTS = [
  {
    id: "events",
    title: "Events",
    content: (
      <>
        <p>
          The first topic of every event is its name, and the second one is the number of the market.{" "}
          <code>traded</code> and <code>claimed</code> have the trader as a third topic.
        </p>
        <DocsTable
          head={["Event", "Published when", "Contents"]}
          rows={[
            [code("market_opened"), "A market is created", "The whole market and its source"],
            [
              code("traded"),
              "Shares are bought or sold",
              "Orders, all chances after the trade, volume, fee, cost, payment and the number of the trade",
            ],
            [code("price_settled"), "A price market has a result", "The closing rate and the winning range"],
            [code("event_settled"), "An event market has a result", "The winning range"],
            [code("refunded"), "A market is refunded", "Nothing more"],
            [
              code("claimed"),
              "A position is paid",
              "The amount, and whether it arrived. If not, it waits in the contract.",
            ],
            [
              code("pool_withdrawn"),
              "The pool is returned. In a market without traders, this is part of the settlement or the refund.",
              "The account that created the market, and the amount",
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "errors",
    title: "Errors",
    content: <p>A refused call changes nothing. The number of the error says why.</p>,
    parts: [
      {
        id: "lookup-errors",
        title: "Looking up",
        content: (
          <DocsTable
            head={["Number", "Name", "Reason"]}
            rows={[
              ["1", code("MarketNotFound"), "There is no market with this number"],
              ["2", code("PositionNotFound"), "The account never traded in this market"],
            ]}
          />
        ),
      },
      {
        id: "opening-errors",
        title: "Creating a market",
        content: (
          <DocsTable
            head={["Number", "Name", "Reason"]}
            rows={[
              ["10", code("BackingOutOfRange"), "The pool is below $100 or above $100,000"],
              ["11", code("ChancesInvalid"), "The number of ranges or an opening chance is not allowed"],
              [
                "12",
                code("DurationOutOfRange"),
                "The market is shorter than 8 minutes or longer than 90 days",
              ],
              ["13", code("CloseNotOnPriceTime"), "The closing time is not a full five minutes"],
              ["14", code("QuestionInvalid"), "The question of an event is not valid"],
              ["15", code("OpeningPriceUnavailable"), "The feed has no price from the last 15 minutes"],
              [
                "16",
                code("EdgesInvalid"),
                "The first edge is not a multiple of the width of the ranges, the width has more than seven decimals, or the last edge is above ten times the price",
              ],
            ]}
          />
        ),
      },
      {
        id: "trade-errors",
        title: "Trading",
        content: (
          <DocsTable
            head={["Number", "Name", "Reason"]}
            rows={[
              ["20", code("TradingEnded"), "Trading in this market is over"],
              ["21", code("QuoteExpired"), "The trade arrived after its own time limit"],
              ["22", code("OrderInvalid"), "An order names ranges or shares that are not possible"],
              ["23", code("ForecastLimit"), "The trade would make a range almost impossible"],
              ["24", code("TradeTooSmall"), "The trade is below $0.10"],
              ["25", code("CostAboveLimit"), "The price has risen above max_cost"],
              ["26", code("NotEnoughShares"), "The trader does not hold the shares to sell"],
            ]}
          />
        ),
      },
      {
        id: "result-errors",
        title: "Results and payouts",
        content: (
          <DocsTable
            head={["Number", "Name", "Reason"]}
            rows={[
              ["30", code("NotClosed"), "The market has not closed yet"],
              ["31", code("AlreadyFinished"), "The market already has a result or was refunded"],
              ["32", code("WrongKindOfMarket"), "The function belongs to the other kind of market"],
              ["33", code("PriceMissing"), "A closing price is missing"],
              [
                "34",
                code("PriceFrozen"),
                "The price did not move after trading ended, so the market must be refunded",
              ],
              ["35", code("CanBeSettled"), "A refund is not possible, because a valid result exists"],
              ["36", code("RangeNotFound"), "The market has no such range"],
              ["37", code("FeedFailed"), "The contract of Reflector stopped with an error"],
              ["40", code("NotFinished"), "There is no result yet"],
              ["41", code("AlreadyPaid"), "The position or the pool was already paid"],
              ["42", code("PositionsUnpaid"), "The pool waits until every position is paid"],
            ]}
          />
        ),
      },
    ],
  },
];

export default function EventsAndErrorsPage() {
  return (
    <DocsPage
      path={PATH}
      lead="The contract publishes an event for every change, so that anyone can rebuild the full history."
      parts={PARTS}
    />
  );
}
