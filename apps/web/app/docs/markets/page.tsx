import { ClockIcon, FlagCheckeredIcon, HourglassIcon, SwapIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Callout } from "@/components/docs/Callout";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsTable } from "@/components/docs/DocsTable";
import { Flow } from "@/components/docs/Flow";
import { docsMetadata } from "@/lib/docs-pages";

const PATH = "/docs/markets";

export const metadata = docsMetadata(PATH);

const PARTS = [
  {
    id: "kinds",
    title: "Kinds of markets",
    content: (
      <>
        <DocsTable
          head={["Kind", "Question", "Length", "Result from"]}
          rows={[
            [
              "Crypto",
              "The price of Bitcoin, Ethereum, Solana, XRP or Stellar",
              "5, 10 or 15 minutes, 1 hour, 1 day, 1 week",
              "Reflector",
            ],
            [
              "Currencies",
              "The rate of the euro, the pound, the Canadian dollar, the Mexican peso or the Brazilian real",
              "1 week, and 1 month for the peso and the real",
              "Reflector",
            ],
            [
              "Events",
              "Questions whose answer is a number: weather, economy, social media, films, AI chips, companies, space",
              "2 days to 11 weeks",
              "Polymarket",
            ],
          ]}
        />
        <p>
          The Fair Guess server creates these markets by itself. The length of a short crypto market is the
          time it can be traded. The result follows 5 minutes after trading stops, and 20 minutes after it in
          a market of 1 hour.
        </p>
        <p>
          The longer lengths are rounded. A market of 1 day closes at 17:00 UTC, so it lasts between 20 and 44
          hours. A currency market closes on a workday, so it can be a few days shorter than its name says.
        </p>
        <p>
          For events, the server uses questions that already exist on Polymarket, with the same ranges. Every
          market page names its source and links to it.
        </p>
      </>
    ),
  },
  {
    id: "find",
    title: "Finding a market",
    content: (
      <>
        <p>
          The <Link href="/markets">list of markets</Link> starts with a mix of all kinds. Two menus above it
          change what it shows:
        </p>
        <DocsTable
          head={["Menu", "Choice", "What the list shows"]}
          rows={[
            ["Ends", "Within 1 hour, 24 hours or 7 days", "Markets whose trading stops within this time"],
            ["Ends", "After 24 hours", "Longer markets only, without the short crypto markets"],
            ["Sort", "Ending soon", "The market whose trading stops first on top"],
            ["Sort", "Newest", "The latest market on top, and crypto markets of an hour or less at the end"],
            ["Sort", "Most traded", "The market with the highest volume on top"],
          ]}
        />
        <p>
          The label “New” stays on a market for the first quarter of its trading time, and for 24 hours at
          most. Crypto markets of an hour or less never carry it, because a new one opens every few minutes.
        </p>
        <p>
          “Starting soon” lists the coin and currency markets that the Fair Guess server should open in the
          next 24 hours. Their forecast appears only when they open, because it depends on the price at that
          moment. If the server is late, the list says so. Event markets are missing there, because they have
          no fixed opening time.
        </p>
        <p>In all three orders of the Sort menu above, Community markets come after those of Fair Guess.</p>
      </>
    ),
  },
  {
    id: "community",
    title: "Community markets",
    content: (
      <p>
        Anyone can <Link href="/docs/create-a-market">create a market</Link> on the same coins and currencies.
        On the site, the result of a coin comes within about a day, and that of a currency within about a
        month. A program that calls the contract can choose 8 minutes to 90 days. These markets carry the
        label “Community”. The contract applies the same rules to them, and their result comes from Reflector
        as well. Their creator chooses the first forecast, supplies the pool and receives the fees.
      </p>
    ),
  },
  {
    id: "ranges",
    title: "Ranges",
    content: (
      <>
        <p>
          A market has 2 to 64 ranges that lie side by side and never overlap. The first and the last one are
          open, such as “below 18.00” and “22.25 or more”, so every possible result belongs to exactly one
          range.
        </p>
        <p>
          A range includes its lower end and not its upper end. A rate of exactly 20.00 belongs to “20.00 –
          20.25”, not to “19.75 – 20.00”.
        </p>
      </>
    ),
  },
  {
    id: "opening-chances",
    title: "The first forecast",
    content: (
      <>
        <p>
          A price market of Fair Guess, or one created on the site, opens with its highest chances around the
          current price. Its creator chooses how far the other chances spread. A program that calls the
          contract can set any first chances, so the first forecast of a Community market can be far from the
          price.
        </p>
        <p>
          An event market opens close to the odds that the same question has on Polymarket at that moment. All
          ranges share 5% of the chance evenly, so that none starts almost impossible. From then on, only
          trades change the forecast.
        </p>
      </>
    ),
  },
  {
    id: "stages",
    title: "The life of a market",
    content: (
      <>
        <Flow
          steps={[
            { icon: SwapIcon, title: "Open", text: "Shares can be bought and sold" },
            { icon: HourglassIcon, title: "Trading ended", text: "The last quarter of the time" },
            { icon: ClockIcon, title: "Closed", text: "The result is being read" },
            { icon: FlagCheckeredIcon, title: "Settled", text: "Winners are paid, or all get refunds" },
          ]}
        />
        <p>
          Trading stops for the last quarter of a market. In a price market it also stops before the first
          price that decides the result, which is at least 5 minutes before the close. Without this pause, a
          trader could wait until the result is almost certain and take money from the pool without any risk.
        </p>
        <Callout>
          The rules at the bottom of every market page show the exact times. They cannot change after the
          market has opened.
        </Callout>
        <p>
          <Link href="/docs/results">Results and refunds</Link> explains what happens after the close.
        </p>
      </>
    ),
  },
];

export default function MarketsAndRangesPage() {
  return (
    <DocsPage
      path={PATH}
      lead="A market is one question with a number for an answer. Its ranges cover every possible result."
      parts={PARTS}
    />
  );
}
