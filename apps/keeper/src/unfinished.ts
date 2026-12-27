import type { Market } from "@fair-guess/kit/market";
import { readMarketCount, readMarkets } from "@fair-guess/kit/read";

import { chain } from "./accounts.ts";

/** Markets that need nothing more, so that they are read only once. */
const finished = new Set<number>();
/** The network archives a market 30 days after its close, and then no longer returns it. One of the newest
    can be missing for another reason: the server that was asked does not know it yet. */
const NEWEST = 100;

/** Every market in which something is left to settle, pay or collect. */
export async function readUnfinished(): Promise<Market[]> {
  const count = await readMarketCount(chain);
  const ids = Array.from({ length: count }, (_, i) => i + 1).filter((id) => !finished.has(id));
  const markets = await readMarkets(chain, ids);
  const found = new Set(markets.map(({ id }) => id));
  for (const id of ids) if (!found.has(id) && id <= count - NEWEST) finished.add(id);
  for (const market of markets) if (isFinished(market)) finished.add(market.id);
  return markets.filter(({ id }) => !finished.has(id));
}

function isFinished(market: Market): boolean {
  return market.status !== "open" && market.unpaid_positions === 0 && market.vault === 0n;
}
