import type { PoolReturn } from "@fair-guess/kit/event";
import {
  type FeedRate,
  kindOf,
  LISTED_PER_CREATOR,
  type Market,
  type MarketKind,
  type Position,
} from "@fair-guess/kit/market";
import { writeMarket, writePosition } from "@fair-guess/kit/market-json";
import type { PositionKey } from "@fair-guess/kit/read";
import { type Timeframe, timeframeOf } from "@fair-guess/kit/timeframe";

import { config } from "./config.ts";
import { database } from "./database.ts";

/** The present state of every market and position. A record is the JSON that the API sends, so an answer
    joins the records and never has to read them. */

const insertMarket = database.prepare(
  `INSERT INTO market (id, kind, timeframe, closes_at, is_ours, is_finished, change, record)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)
   ON CONFLICT (id) DO UPDATE SET
     is_finished = excluded.is_finished, change = excluded.change, record = excluded.record`,
);
/** The network archives old records, and a position without its market is of no use. */
const insertPosition = database.prepare(
  `INSERT INTO position (trader, market_id, record)
   SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM market WHERE id = ?2)
   ON CONFLICT (trader, market_id) DO UPDATE SET record = excluded.record`,
);
/** Reading the same event twice changes nothing. */
const insertPoolReturn = database.prepare(
  `INSERT INTO pool_return (market_id, amount, time, hash) VALUES (?, ?, ?, ?)
   ON CONFLICT (market_id) DO NOTHING`,
);
const insertRate = database.prepare(
  `INSERT INTO rate (feed, asset, price, time) VALUES (?, ?, ?, ?)
   ON CONFLICT (feed, asset) DO UPDATE SET price = excluded.price, time = excluded.time
   WHERE excluded.time > time`,
);

/** Returns the saved JSON. */
export function saveMarket(market: Market, change: number): string {
  const { id, source, creator, closes_at: closesAt } = market;
  const timeframe = source.kind === "price" ? timeframeOf(market) : null;
  /** Anyone can open price markets, but only Fair Guess can open those on events. */
  const isOurs = source.kind === "event" || creator === config.KEEPER_ADDRESS ? 1 : 0;
  const isFinished = market.status === "open" ? 0 : 1;
  const record = writeMarket({ ...market, change });
  insertMarket.run(id, kindOf(source), timeframe, closesAt, isOurs, isFinished, change, record);
  return record;
}

export function savePosition({ marketId, trader }: PositionKey, position: Position): void {
  insertPosition.run(trader, marketId, writePosition(position));
}

export function savePoolReturn({ marketId, amount, time, hash }: PoolReturn): void {
  insertPoolReturn.run(marketId, amount, time, hash);
}

/** Whether any of them is newer than the saved one. */
export function saveRates(rates: readonly FeedRate[]): boolean {
  const saved = rates.map(({ feed, asset, price, time }) => insertRate.run(feed, asset, price, time));
  return saved.some(({ changes }) => Number(changes) > 0);
}

const oneMarket = database.prepare("SELECT record FROM market WHERE id = ?");
/** Anyone can open any number of price markets. The order keeps those of Fair Guess in the list, and the
    limit for each creator leaves room for the markets of all others. */
const unfinished = database.prepare(
  `SELECT record FROM (
     SELECT id, is_ours, record,
       ROW_NUMBER() OVER (PARTITION BY json_extract(record, '$.creator') ORDER BY id DESC) AS place
     FROM market WHERE is_finished = 0
   ) WHERE is_ours = 1 OR place <= ${LISTED_PER_CREATOR} ORDER BY is_ours DESC, id DESC LIMIT ?`,
);
const unfinishedCount = database.prepare("SELECT COUNT(*) AS count FROM market WHERE is_finished = 0");
const changed = database.prepare("SELECT record FROM market WHERE change > ? ORDER BY change LIMIT ?");
const results = (filter: string) =>
  database.prepare(
    `SELECT closes_at, id, record FROM market WHERE is_finished = 1 ${filter}
     AND (closes_at, id) < (?, ?) ORDER BY closes_at DESC, id DESC LIMIT ?`,
  );
/** An index serves each of them, so a long list of results stays quick to read. */
const resultsOf = (filter: string) => ({
  all: results(filter),
  kind: results(`${filter} AND kind = ?`),
  timeframe: results(`${filter} AND kind = ? AND timeframe = ?`),
});
const resultsOfEveryone = resultsOf("");
const ourResults = resultsOf("AND is_ours = 1");
const byTrader = database.prepare(
  `SELECT market_id, market.record AS market, position.record AS position
   FROM position JOIN market ON market.id = market_id
   WHERE trader = ? AND market_id < ? ORDER BY market_id DESC LIMIT ?`,
);
const byCreator = database.prepare(
  `SELECT id, record, CAST(amount AS TEXT) AS returned, hash
   FROM market LEFT JOIN pool_return ON market_id = id
   WHERE json_extract(record, '$.creator') = ? AND id < ? ORDER BY id DESC LIMIT ?`,
);
const allRates = database.prepare("SELECT feed, asset, price, time FROM rate ORDER BY feed, asset");

const recordOf = (row: Record<string, unknown>) => String(row["record"]);

export function findMarket(id: number): string | null {
  const row = oneMarket.get(id);
  return row ? recordOf(row) : null;
}

/** The markets that have no result yet, those of Fair Guess first and then the newest of each other creator. */
export function unfinishedMarkets(limit: number): { markets: string[]; isComplete: boolean } {
  const markets = unfinished.all(limit).map(recordOf);
  return { markets, isComplete: markets.length === Number(unfinishedCount.get()?.["count"]) };
}

/** The markets that changed after a change, the oldest change first. */
export function changedMarkets(since: number, limit: number): string[] {
  return changed.all(since, limit).map(recordOf);
}

type ResultRequest = {
  kind?: MarketKind | undefined;
  /** Counts only together with a kind. */
  timeframe?: Timeframe | undefined;
  /** Leaves out the markets of other creators. */
  isOurs: boolean;
  /** The last market of the page before. */
  before?: { closesAt: number; id: number } | undefined;
  limit: number;
};

/** Markets that ended with a result or a refund, the latest to close on top. */
export function finishedMarkets({ kind, timeframe, isOurs, before, limit }: ResultRequest) {
  const { closesAt, id } = before ?? { closesAt: Number.MAX_SAFE_INTEGER, id: 0 };
  const queries = isOurs ? ourResults : resultsOfEveryone;
  const rows = !kind
    ? queries.all.all(closesAt, id, limit + 1)
    : !timeframe
      ? queries.kind.all(kind, closesAt, id, limit + 1)
      : queries.timeframe.all(kind, timeframe, closesAt, id, limit + 1);
  const shown = rows.slice(0, limit);
  const last = shown.at(-1);
  return {
    markets: shown.map(recordOf),
    next: rows.length > limit && last ? `${Number(last["closes_at"])}-${Number(last["id"])}` : null,
  };
}

/** `before` is the number of the last market of the page before. */
type NewestRequest = { before?: number | undefined; limit: number };

/** The markets that an account opened, the newest on top, each with what came back from its pool. */
export function creatorMarkets(creator: string, { before, limit }: NewestRequest) {
  const rows = byCreator.all(creator, before ?? Number.MAX_SAFE_INTEGER, limit + 1);
  const shown = rows.slice(0, limit);
  return {
    markets: shown.map((row) => {
      const poolReturn = row["hash"] === null ? null : { amount: row["returned"], hash: row["hash"] };
      return `{"market":${recordOf(row)},"pool_return":${JSON.stringify(poolReturn)}}`;
    }),
    next: rows.length > limit ? String(shown.at(-1)?.["id"]) : null,
  };
}

/** What a trader has or had, each with its market, the newest market on top. */
export function traderPositions(trader: string, { before, limit }: NewestRequest) {
  const rows = byTrader.all(trader, before ?? Number.MAX_SAFE_INTEGER, limit + 1);
  const shown = rows.slice(0, limit);
  return {
    positions: shown.map(
      (row) => `{"market":${String(row["market"])},"position":${String(row["position"])}}`,
    ),
    next: rows.length > limit ? String(shown.at(-1)?.["market_id"]) : null,
  };
}

/** The latest price of each asset that Reflector published, as JSON. */
export function latestRates(): string {
  return JSON.stringify(allRates.all());
}

/** A finished market changes until its vault is empty, which is when everyone and its creator are paid. */
const idsThatCanChange = database.prepare(
  "SELECT id FROM market WHERE is_finished = 0 OR json_extract(record, '$.vault') <> '0'",
);
const allIds = database.prepare("SELECT id FROM market");
const allPositions = database.prepare("SELECT trader, market_id FROM position");
const incomplete = database.prepare(
  `SELECT id, json_extract(record, '$.traders') AS traders FROM market
   LEFT JOIN (SELECT market_id, COUNT(*) AS saved FROM position GROUP BY market_id) ON market_id = id
   WHERE traders > COALESCE(saved, 0)`,
);

export function marketsThatCanChange(): number[] {
  return idsThatCanChange.all().map((row) => Number(row["id"]));
}

/** The numbers of all of them. */
export function savedMarkets(): Set<number> {
  return new Set(allIds.all().map((row) => Number(row["id"])));
}

/** The key of every saved position. */
export function savedPositions(): PositionKey[] {
  return allPositions
    .all()
    .map((row) => ({ marketId: Number(row["market_id"]), trader: String(row["trader"]) }));
}

/** Markets that have more traders than positions are saved for. */
export function marketsWithoutAllPositions(): { id: number; traders: number }[] {
  return incomplete.all().map((row) => ({ id: Number(row["id"]), traders: Number(row["traders"]) }));
}
