import * as v from "valibot";

import type { MarketEvent } from "@fair-guess/kit/event";
import { roundChances } from "@fair-guess/kit/market-json";

import { database } from "./database.ts";

/** The trades, results and payouts of all markets, as the contract announced them. */

const COLUMNS = "id, market_id, type, time, hash, trader, chances, orders, amount";
/** Charts show whole percents, so a chance needs no more than this. */
const CHANCE_DECIMALS = 4;

/** Reading the same event twice changes nothing, because its ID is unique. */
const insertEvent = database.prepare(
  `INSERT INTO event (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
);
const byMarket = database.prepare(
  `SELECT ${COLUMNS} FROM event WHERE market_id = ? AND id < ? ORDER BY id DESC LIMIT ?`,
);
const byTrader = database.prepare(
  `SELECT ${COLUMNS} FROM event WHERE trader = ? AND id < ? ORDER BY id DESC LIMIT ?`,
);
const tradesOfAll = database.prepare(
  `SELECT ${COLUMNS} FROM event WHERE type = 'traded' AND id < ? ORDER BY id DESC LIMIT ?`,
);
for (const statement of [byMarket, byTrader, tradesOfAll]) statement.setReadBigInts(true);

/** Comes after every event ID, which are digits and a dash. */
const NEWEST = "~";

const wholeNumber = v.pipe(v.bigint(), v.transform(Number));
const order = v.object({ first: v.number(), last: v.number(), shares: v.number() });

const rowSchema = v.object({
  id: v.string(),
  market_id: wholeNumber,
  type: v.string(),
  time: wholeNumber,
  hash: v.string(),
  trader: v.nullable(v.string()),
  /** The chance of each range after the event. */
  chances: v.nullable(v.pipe(v.string(), v.parseJson(), v.array(v.number()))),
  orders: v.nullable(v.pipe(v.string(), v.parseJson(), v.array(order))),
  /** What a trade cost or a claim paid. It leaves as text, because JSON has no whole numbers this large. */
  amount: v.nullable(v.pipe(v.bigint(), v.transform(String))),
});

type HistoryRow = v.InferOutput<typeof rowSchema>;
type HistoryPage = { events: HistoryRow[]; next: string | null };
type PageRequest = { before?: string | undefined; limit: number };

export function marketHistory(marketId: number, page: PageRequest): HistoryPage {
  return toPage(byMarket.all(marketId, page.before ?? NEWEST, page.limit + 1), page.limit);
}

export function traderHistory(trader: string, page: PageRequest): HistoryPage {
  return toPage(byTrader.all(trader, page.before ?? NEWEST, page.limit + 1), page.limit);
}

/** The trades of all markets. */
export function allTrades(page: PageRequest): HistoryPage {
  return toPage(tradesOfAll.all(page.before ?? NEWEST, page.limit + 1), page.limit);
}

export function saveEvent(event: MarketEvent): void {
  const { id, marketId, type, time, hash, trader, chances, orders, amount } = event;
  insertEvent.run(
    id,
    marketId,
    type,
    time,
    hash,
    trader,
    chances && JSON.stringify(roundChances(chances, CHANCE_DECIMALS)),
    orders && JSON.stringify(orders),
    amount,
  );
}

/** The extra row only shows that another page exists. */
function toPage(rows: unknown[], limit: number): HistoryPage {
  const events = v.parse(v.array(rowSchema), rows.slice(0, limit));
  return { events, next: rows.length > limit ? (events.at(-1)?.id ?? null) : null };
}
