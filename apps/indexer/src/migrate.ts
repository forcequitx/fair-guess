import { config } from "./config.ts";
import { database } from "./database.ts";

/** Runs once for each new version, before the service starts. Every step runs once, in this order. */
const STEPS = [
  `CREATE TABLE event (
     id TEXT PRIMARY KEY,
     market_id INTEGER NOT NULL,
     type TEXT NOT NULL CHECK (type IN ('opened', 'traded', 'finished', 'claimed')),
     time INTEGER NOT NULL,
     hash TEXT NOT NULL,
     trader TEXT,
     middle REAL,
     width REAL,
     fee INTEGER,
     locked INTEGER,
     payment INTEGER
   ) STRICT;
   CREATE INDEX event_by_market ON event (market_id, id);
   CREATE INDEX event_by_trader ON event (trader, id) WHERE trader IS NOT NULL;
   CREATE INDEX event_that_opened ON event (market_id) WHERE type = 'opened';
   CREATE TABLE progress (
     contract_id TEXT PRIMARY KEY,
     cursor TEXT NOT NULL,
     read_until INTEGER NOT NULL
   ) STRICT;`,
  /** The contract that sells ranges numbers its markets from 1 again, so the old events have to go. */
  `DROP TABLE event;
   DELETE FROM progress;
   CREATE TABLE event (
     id TEXT PRIMARY KEY,
     market_id INTEGER NOT NULL,
     type TEXT NOT NULL CHECK (type IN ('opened', 'traded', 'finished', 'claimed')),
     time INTEGER NOT NULL,
     hash TEXT NOT NULL,
     trader TEXT,
     chances TEXT,
     orders TEXT,
     amount INTEGER
   ) STRICT;
   CREATE INDEX event_by_market ON event (market_id, id);
   CREATE INDEX event_by_trader ON event (trader, id) WHERE trader IS NOT NULL;
   CREATE INDEX event_that_opened ON event (market_id) WHERE type = 'opened';`,
  "CREATE INDEX event_that_traded ON event (id) WHERE type = 'traded';",
  /** The contract that opens markets in groups numbers them from 1 again too. */
  `DELETE FROM event;
   DELETE FROM progress;
   DROP INDEX event_that_opened;
   CREATE TABLE market (
     id INTEGER PRIMARY KEY,
     kind TEXT NOT NULL CHECK (kind IN ('currencies', 'crypto', 'events')),
     timeframe TEXT,
     is_finished INTEGER NOT NULL DEFAULT 0 CHECK (is_finished IN (0, 1))
   ) STRICT;
   CREATE INDEX market_without_result ON market (id) WHERE is_finished = 0;
   CREATE INDEX result_by_kind ON market (kind, id) WHERE is_finished = 1;
   CREATE INDEX result_by_timeframe ON market (kind, timeframe, id) WHERE is_finished = 1;`,
  /** Markets and positions are now saved in full. Reading all events again fills the new tables. */
  `DELETE FROM event;
   DROP TABLE progress;
   DROP TABLE market;
   CREATE TABLE progress (
     contract_id TEXT PRIMARY KEY,
     cursor TEXT NOT NULL,
     read_until INTEGER NOT NULL,
     change INTEGER NOT NULL
   ) STRICT;
   CREATE TABLE market (
     id INTEGER PRIMARY KEY,
     kind TEXT NOT NULL CHECK (kind IN ('currencies', 'crypto', 'events')),
     timeframe TEXT,
     closes_at INTEGER NOT NULL,
     is_finished INTEGER NOT NULL CHECK (is_finished IN (0, 1)),
     change INTEGER NOT NULL,
     record TEXT NOT NULL
   ) STRICT;
   CREATE INDEX market_without_result ON market (id) WHERE is_finished = 0;
   CREATE INDEX market_by_change ON market (change);
   CREATE INDEX result_by_time ON market (closes_at, id) WHERE is_finished = 1;
   CREATE INDEX result_by_kind ON market (kind, closes_at, id) WHERE is_finished = 1;
   CREATE INDEX result_by_timeframe ON market (kind, timeframe, closes_at, id) WHERE is_finished = 1;
   CREATE TABLE position (
     trader TEXT NOT NULL,
     market_id INTEGER NOT NULL REFERENCES market (id),
     record TEXT NOT NULL,
     PRIMARY KEY (trader, market_id)
   ) STRICT, WITHOUT ROWID;
   CREATE INDEX position_by_market ON position (market_id);
   CREATE TABLE rate (
     feed TEXT NOT NULL CHECK (feed IN ('currencies', 'crypto')),
     asset TEXT NOT NULL,
     price REAL NOT NULL,
     time INTEGER NOT NULL,
     PRIMARY KEY (feed, asset)
   ) STRICT, WITHOUT ROWID;
   CREATE TABLE outdated_market (id INTEGER PRIMARY KEY) STRICT;
   CREATE TABLE outdated_position (
     market_id INTEGER NOT NULL,
     trader TEXT NOT NULL,
     PRIMARY KEY (market_id, trader)
   ) STRICT, WITHOUT ROWID;`,
  /** The network refuses a place this old, so reading starts again at the oldest event it still has. That
      fills the new table with the returns of the last week. */
  `CREATE INDEX market_by_creator ON market (json_extract(record, '$.creator'), id);
   CREATE TABLE pool_return (
     market_id INTEGER PRIMARY KEY,
     amount INTEGER NOT NULL,
     time INTEGER NOT NULL,
     hash TEXT NOT NULL
   ) STRICT;
   UPDATE progress SET cursor = '0-0';`,
  /** The default lets the version before go on writing after a deployment that failed. */
  `ALTER TABLE market ADD COLUMN is_ours INTEGER NOT NULL DEFAULT 0 CHECK (is_ours IN (0, 1));
   UPDATE market SET is_ours = 1
     WHERE kind = 'events' OR json_extract(record, '$.creator') = '${config.KEEPER_ADDRESS}';
   CREATE INDEX our_result_by_time ON market (closes_at, id) WHERE is_finished = 1 AND is_ours = 1;
   CREATE INDEX our_result_by_kind ON market (kind, closes_at, id) WHERE is_finished = 1 AND is_ours = 1;
   CREATE INDEX our_result_by_timeframe ON market (kind, timeframe, closes_at, id)
     WHERE is_finished = 1 AND is_ours = 1;`,
];

/** Everything that was read from the contract, the tables that name others first. */
const COPIES = [
  "position",
  "market",
  "event",
  "pool_return",
  "rate",
  "outdated_market",
  "outdated_position",
  "progress",
];

const row = database.prepare("PRAGMA user_version").get();
const done = Number(row?.["user_version"] ?? 0);
for (const [i, step] of STEPS.entries()) {
  if (i < done) continue;
  database.exec(`BEGIN; ${step} PRAGMA user_version = ${i + 1}; COMMIT;`);
  console.log(`finished step ${i + 1}`);
}
/** Every contract numbers its markets from 1, so the markets of two contracts cannot be kept together. */
if (database.prepare("SELECT 1 FROM progress WHERE contract_id <> ?").get(config.CONTRACT_ID)) {
  database.exec(`BEGIN; ${COPIES.map((table) => `DELETE FROM ${table};`).join(" ")} COMMIT;`);
  console.log("removed the copy of another contract");
}
console.log(`the database is at step ${STEPS.length}`);
database.close();
