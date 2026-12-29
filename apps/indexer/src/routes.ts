import { StrKey } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { MARKET_KINDS } from "@fair-guess/kit/market";
import { TIMEFRAMES } from "@fair-guess/kit/timeframe";

import { changesSince } from "./changes.ts";
import { allTrades, marketHistory, traderHistory } from "./history.ts";
import { latestChange, secondsBehind } from "./progress.ts";
import {
  creatorMarkets,
  findMarket,
  finishedMarkets,
  latestRates,
  traderPositions,
  unfinishedMarkets,
} from "./records.ts";

/** What each address of the API answers. */

/** Far above the hundred or so markets of the keeper, so its markets and the event markets, which lead
    the list, always fit before the markets of others. */
const MOST_UNFINISHED = 500;
const MOST_RECORDS = 100;
/** The chart of one market needs many events at once. */
const MOST_EVENTS = 1_000;

export type Answer = { json: string } | { status: 400 | 404; title: string };
type Parameters = Record<string, string>;

const NO_ACCOUNT: Answer = { status: 404, title: "This is not the address of an account." };

const wholeNumber = v.pipe(v.string(), v.regex(/^\d{1,15}$/), v.transform(Number));
const limitUpTo = (most: number) => v.optional(v.pipe(wholeNumber, v.minValue(1), v.maxValue(most)), "20");

const eventPage = v.object({
  before: v.optional(v.pipe(v.string(), v.regex(/^\d{1,20}-\d{1,10}$/))),
  limit: limitUpTo(MOST_EVENTS),
});
/** `before` is the number of the last market of the page before. */
const marketPage = v.object({ before: v.optional(wholeNumber), limit: limitUpTo(MOST_RECORDS) });
const resultPage = v.object({
  kind: v.optional(v.picklist(MARKET_KINDS)),
  timeframe: v.optional(v.picklist(TIMEFRAMES)),
  by: v.optional(v.literal("fair-guess")),
  /** The closing time and the number of the last market of the page before. */
  before: v.optional(
    v.pipe(
      v.string(),
      v.regex(/^\d{1,12}-\d{1,9}$/),
      v.transform((text) => {
        const [closesAt = 0, id = 0] = text.split("-").map(Number);
        return { closesAt, id };
      }),
    ),
  ),
  limit: limitUpTo(MOST_RECORDS),
});

/** Contracts can trade and create markets too. */
const isAccount = (text: string) => StrKey.isValidEd25519PublicKey(text) || StrKey.isValidContract(text);
const listOf = (records: readonly string[]) => `[${records.join(",")}]`;

/** Checks the settings of a page first. */
function answerPage<Page>(
  schema: v.GenericSchema<unknown, Page>,
  parameters: Parameters,
  read: (page: Page) => Answer,
): Answer {
  const page = v.safeParse(schema, parameters);
  return page.success ? read(page.output) : { status: 400, title: "The page settings are not valid." };
}

const ROUTES: readonly { path: RegExp; answer: (part: string, parameters: Parameters) => Answer }[] = [
  {
    path: /^\/api\/health$/,
    answer: () => ({ json: `{"secondsBehind":${secondsBehind()}}` }),
  },
  {
    path: /^\/api\/markets$/,
    answer: () => {
      const { markets, isComplete } = unfinishedMarkets(MOST_UNFINISHED);
      const facts = `"change":${latestChange()},"isComplete":${isComplete}`;
      return { json: `{${facts},"markets":${listOf(markets)},"rates":${latestRates()}}` };
    },
  },
  {
    /** The same as the first message of the live stream, for visitors whose stream does not work. */
    path: /^\/api\/changes$/,
    answer: (_, parameters) =>
      answerPage(v.object({ since: wholeNumber }), parameters, ({ since }) => {
        const age = `"secondsBehind":${secondsBehind()}`;
        const changes = changesSince(since);
        if (!changes) {
          return { json: `{"change":${latestChange()},"isReset":true,${age},"markets":[],"rates":[]}` };
        }
        const { change, markets, rates } = changes;
        const facts = `"change":${change},"isReset":false,${age}`;
        return { json: `{${facts},"markets":${listOf(markets)},"rates":${rates}}` };
      }),
  },
  {
    path: /^\/api\/markets\/(\d{1,9})$/,
    answer: (id) => {
      const market = findMarket(Number(id));
      if (!market) return { status: 404, title: "This market does not exist." };
      return { json: `{"change":${latestChange()},"market":${market},"rates":${latestRates()}}` };
    },
  },
  {
    path: /^\/api\/markets\/(\d{1,9})\/events$/,
    answer: (id, parameters) =>
      answerPage(eventPage, parameters, (page) => ({ json: marketHistory(Number(id), page) })),
  },
  {
    path: /^\/api\/results$/,
    answer: (_, parameters) =>
      answerPage(resultPage, parameters, ({ by, ...page }) => {
        const { markets, next } = finishedMarkets({ ...page, isOurs: by === "fair-guess" });
        return { json: `{"markets":${listOf(markets)},"next":${JSON.stringify(next)}}` };
      }),
  },
  {
    path: /^\/api\/traders\/([A-Z2-7]{56})\/positions$/,
    answer: (trader, parameters) =>
      answerPage(marketPage, parameters, (page) => {
        if (!isAccount(trader)) return NO_ACCOUNT;
        const { positions, next } = traderPositions(trader, page);
        const facts = `"change":${latestChange()},"next":${JSON.stringify(next)}`;
        return { json: `{${facts},"positions":${listOf(positions)}}` };
      }),
  },
  {
    path: /^\/api\/traders\/([A-Z2-7]{56})\/events$/,
    answer: (trader, parameters) =>
      answerPage(eventPage, parameters, (page) =>
        isAccount(trader) ? { json: traderHistory(trader, page) } : NO_ACCOUNT,
      ),
  },
  {
    path: /^\/api\/creators\/([A-Z2-7]{56})\/markets$/,
    answer: (creator, parameters) =>
      answerPage(marketPage, parameters, (page) => {
        if (!isAccount(creator)) return NO_ACCOUNT;
        const { markets, next } = creatorMarkets(creator, page);
        const facts = `"change":${latestChange()},"next":${JSON.stringify(next)}`;
        return { json: `{${facts},"markets":${listOf(markets)}}` };
      }),
  },
  {
    path: /^\/api\/trades$/,
    answer: (_, parameters) => answerPage(eventPage, parameters, (page) => ({ json: allTrades(page) })),
  },
];

export function answerFor(url: URL): Answer {
  for (const { path, answer } of ROUTES) {
    const match = path.exec(url.pathname);
    if (match) return answer(match[1] ?? "", Object.fromEntries(url.searchParams));
  }
  return { status: 404, title: "There is nothing at this address." };
}
