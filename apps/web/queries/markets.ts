import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import * as v from "valibot";

import { readMarket, readMarkets } from "@/lib/api";
import type { MarketNews } from "@/lib/known-markets";

/** The indexer runs on the same machine, so it answers within a few milliseconds. */
const INDEXER_URL = v.parse(
  v.optional(v.pipe(v.string(), v.url("INDEXER_URL must be an address")), "http://127.0.0.1:3001"),
  process.env.INDEXER_URL,
);

/** `null` when the indexer did not answer. The page then says so and tries again. */
async function find<Answer>(read: () => Promise<Answer>): Promise<Answer | null> {
  /** Prices change all the time, so they never belong to a page that was made earlier. */
  await connection();
  try {
    return await read();
  } catch (error) {
    console.error("the indexer could not be read", error);
    return null;
  }
}

/** Every market without a result. */
export function findMarkets(): Promise<MarketNews | null> {
  return find(() => readMarkets(INDEXER_URL));
}

/** The page and its title need the same market, so one request reads it once. */
export const findMarket = cache((id: number): Promise<MarketNews | "missing" | null> =>
  find(async () => {
    const answer = await readMarket(id, INDEXER_URL);
    if (!answer) return "missing";
    return { change: answer.change, markets: [answer.market], rates: answer.rates };
  }),
);
