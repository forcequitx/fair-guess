import * as v from "valibot";

import type { MarketKind } from "@fair-guess/kit/market";
import { marketJson, moneyJson, positionJson, rateJson } from "@fair-guess/kit/market-json";
import type { Timeframe } from "@fair-guess/kit/timeframe";

/** The API of the indexer, which copies the contract ledger by ledger. Every read rejects when it cannot
    be reached. */

const TIMEOUT_MS = 8_000;
const RESULTS_PER_PAGE = 24;
/** The positions of a trader and the markets of a creator are read in pages, up to a thousand of each. */
const OWN_PER_PAGE = 100;
const MOST_OWN_PAGES = 10;

const eventJson = v.object({
  id: v.string(),
  market_id: v.number(),
  type: v.picklist(["opened", "traded", "finished", "claimed"]),
  time: v.number(),
  hash: v.string(),
  trader: v.nullable(v.string()),
  /** The chance of each range after the event, from 0 to 1. */
  chances: v.nullable(v.array(v.number())),
  orders: v.nullable(v.array(v.object({ first: v.number(), last: v.number(), shares: v.number() }))),
  /** What a trade cost or a claim paid. */
  amount: v.nullable(moneyJson),
});

const eventPage = v.object({ events: v.array(eventJson), next: v.nullable(v.string()) });
export type HistoryEvent = v.InferOutput<typeof eventJson>;

/** `change` grows with every change of any market, so it says how new an answer is. */
const marketsAnswer = v.object({
  change: v.number(),
  markets: v.array(marketJson),
  rates: v.array(rateJson),
});
export type MarketsAnswer = v.InferOutput<typeof marketsAnswer> & { isList: true };

/** `isReset` means that too much has changed to send, so the page has to be read again. `secondsBehind` is how
    old the copy of the indexer is. */
const changesAnswer = v.object({
  change: v.number(),
  isReset: v.boolean(),
  secondsBehind: v.number(),
  markets: v.array(marketJson),
  rates: v.array(rateJson),
});
export type ChangesAnswer = v.InferOutput<typeof changesAnswer>;

const marketAnswer = v.object({ change: v.number(), market: marketJson, rates: v.array(rateJson) });
export type MarketAnswer = v.InferOutput<typeof marketAnswer>;

const resultsAnswer = v.object({ markets: v.array(marketJson), next: v.nullable(v.string()) });
export type ResultsAnswer = v.InferOutput<typeof resultsAnswer>;

const positionsAnswer = v.object({
  change: v.number(),
  positions: v.array(v.object({ market: marketJson, position: positionJson })),
  next: v.nullable(v.string()),
});
export type OwnPosition = v.InferOutput<typeof positionsAnswer>["positions"][number];

const createdAnswer = v.object({
  change: v.number(),
  markets: v.array(
    v.object({
      market: marketJson,
      /** What came back from the pool. `null` until then, and when the indexer missed that event. */
      pool_return: v.nullable(v.object({ amount: moneyJson, hash: v.string() })),
    }),
  ),
  next: v.nullable(v.string()),
});
export type CreatedMarket = v.InferOutput<typeof createdAnswer>["markets"][number];

export const liveMessage = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({
    markets: v.array(marketJson),
    /** The traders whose positions changed. */
    traders: v.array(v.string()),
    rates: v.array(rateJson),
  }),
);
export const aliveMessage = v.pipe(v.string(), v.parseJson(), v.object({ secondsBehind: v.number() }));

/** `null` when there is nothing at the address. `origin` is empty in the browser, where the API belongs to
    the site itself. */
async function request<Value>(
  path: string,
  schema: v.GenericSchema<unknown, Value>,
  origin = "",
): Promise<Value | null> {
  const answer = await fetch(`${origin}/api/${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (answer.status === 404) return null;
  if (!answer.ok) throw new Error(`the API answered ${answer.status}`);
  return v.parse(schema, await answer.json());
}

function known<Value>(value: Value | null): Value {
  if (value === null) throw new Error("the API has no such address");
  return value;
}

/** The markets without a result: all of Fair Guess and the newest of every other creator. */
export async function readMarkets(origin?: string): Promise<MarketsAnswer> {
  return { ...known(await request("markets", marketsAnswer, origin)), isList: true };
}

/** Everything after the change `since`. */
export async function readChanges(since: number): Promise<ChangesAnswer> {
  return known(await request(`changes?since=${since}`, changesAnswer));
}

/** `null` when the market does not exist. */
export function readMarket(id: number, origin?: string): Promise<MarketAnswer | null> {
  return request(`markets/${id}`, marketAnswer, origin);
}

/** Newest first. */
export async function readMarketEvents(id: number, limit: number): Promise<HistoryEvent[]> {
  return known(await request(`markets/${id}/events?limit=${limit}`, eventPage)).events;
}

export async function readTraderEvents(trader: string, limit: number): Promise<HistoryEvent[]> {
  return known(await request(`traders/${trader}/events?limit=${limit}`, eventPage)).events;
}

export type ResultFilter = { kind: MarketKind | null; timeframe: Timeframe | null };

/** Markets of Fair Guess that ended with a result or a refund, the latest on top. `before` is the `next` of
    the page before. */
export async function readResults(filter: ResultFilter, before: string | null): Promise<ResultsAnswer> {
  const query = new URLSearchParams({ by: "fair-guess", limit: String(RESULTS_PER_PAGE) });
  if (filter.kind) query.set("kind", filter.kind);
  if (filter.timeframe) query.set("timeframe", filter.timeframe);
  if (before) query.set("before", before);
  return known(await request(`results?${query}`, resultsAnswer));
}

/** Reads page after page, and gives the change of the first one, because later ones can only be newer. */
async function readPages<Page extends { change: number; next: string | null }>(
  path: string,
  schema: v.GenericSchema<unknown, Page>,
): Promise<{ pages: Page[]; change: number }> {
  const pages: Page[] = [];
  let before = "";
  while (pages.length < MOST_OWN_PAGES) {
    const page = known(await request(`${path}?limit=${OWN_PER_PAGE}${before}`, schema));
    pages.push(page);
    if (page.next === null) break;
    before = `&before=${page.next}`;
  }
  return { pages, change: pages[0]?.change ?? 0 };
}

/** What a trader has or had, the newest market on top. */
export async function readTraderPositions(trader: string) {
  const { pages, change } = await readPages(`traders/${trader}/positions`, positionsAnswer);
  return { positions: pages.flatMap(({ positions }) => positions), change };
}

/** The markets that an account created, the newest on top. */
export async function readCreatorMarkets(creator: string): Promise<CreatedMarket[]> {
  const { pages } = await readPages(`creators/${creator}/markets`, createdAnswer);
  return pages.flatMap(({ markets }) => markets);
}
