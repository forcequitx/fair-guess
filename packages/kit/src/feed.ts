import { xdr } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { CRYPTO_FEED, CURRENCY_FEED } from "./addresses.ts";
import { type PriceSource, rateFor } from "./market.ts";
import type { Chain } from "./network.ts";
import { simulate } from "./simulate.ts";

const FEED_PRICE_ONE = 1e14;

const priceSchema = v.nullable(
  v.object({
    price: v.pipe(
      v.bigint(),
      v.transform((value) => Number(value) / FEED_PRICE_ONE),
    ),
    timestamp: v.pipe(v.bigint(), v.transform(Number)),
  }),
);

/** The latest price or rate in the direction the market follows, such as pesos per dollar. */
export async function readLatestRate(
  chain: Chain,
  source: Pick<PriceSource, "feed" | "asset" | "inverted">,
): Promise<{ rate: number; time: number } | null> {
  const feed = { ...chain, contractId: source.feed === "currencies" ? CURRENCY_FEED : CRYPTO_FEED };
  const asset = xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Other"), xdr.ScVal.scvSymbol(source.asset)]);
  const latest = v.parse(priceSchema, await simulate(feed, "lastprice", [asset]));
  if (!latest) return null;
  return { rate: rateFor(source, latest.price), time: latest.timestamp };
}
