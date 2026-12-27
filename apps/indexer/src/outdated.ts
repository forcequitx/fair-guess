import type { PositionKey } from "@fair-guess/kit/read";

import { database } from "./database.ts";

/** The markets and positions that changed in the contract since their record here was read. The list is
    saved with the events, so a crash between the events and the records loses nothing. */

const addMarket = database.prepare("INSERT INTO outdated_market (id) VALUES (?) ON CONFLICT DO NOTHING");
const addPosition = database.prepare(
  "INSERT INTO outdated_position (market_id, trader) VALUES (?, ?) ON CONFLICT DO NOTHING",
);
const someMarkets = database.prepare("SELECT id FROM outdated_market ORDER BY id DESC LIMIT ?");
const somePositions = database.prepare(
  "SELECT market_id, trader FROM outdated_position ORDER BY market_id DESC LIMIT ?",
);
const removeMarket = database.prepare("DELETE FROM outdated_market WHERE id = ?");
/** A position whose market is still to be read stays on the list, because only then it can be saved. */
const removePosition = database.prepare(
  `DELETE FROM outdated_position
   WHERE market_id = ? AND trader = ? AND market_id NOT IN (SELECT id FROM outdated_market)`,
);

export type Outdated = { markets: number[]; positions: PositionKey[] };

export function markOutdated({
  markets,
  positions,
}: {
  markets: Iterable<number>;
  positions: PositionKey[];
}) {
  for (const id of markets) addMarket.run(id);
  for (const { marketId, trader } of positions) addPosition.run(marketId, trader);
}

export function readOutdated(limit: number): Outdated {
  return {
    markets: someMarkets.all(limit).map((row) => Number(row["id"])),
    positions: somePositions
      .all(limit)
      .map((row) => ({ marketId: Number(row["market_id"]), trader: String(row["trader"]) })),
  };
}

export function unmarkOutdated({ markets, positions }: Outdated): void {
  for (const id of markets) removeMarket.run(id);
  for (const { marketId, trader } of positions) removePosition.run(marketId, trader);
}
