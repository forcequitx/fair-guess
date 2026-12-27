import * as v from "valibot";

import { HORIZON_URL, USDC_ISSUER } from "./addresses.ts";

const REQUEST_TIMEOUT_MS = 10_000;

const accountSchema = v.object({
  balances: v.array(
    v.object({
      /** With seven decimals, such as "9500.0000000". */
      balance: v.pipe(
        v.string(),
        v.regex(/^\d+\.\d{7}$/),
        v.transform((text) => BigInt(text.replace(".", ""))),
      ),
      asset_type: v.string(),
      asset_code: v.optional(v.string()),
      asset_issuer: v.optional(v.string()),
    }),
  ),
});

/** Balances in the smallest unit. `null` means no account, or an account that cannot hold USDC yet. */
export type Balances = { xlm: bigint | null; usdc: bigint | null };

/** Asks Horizon, whose plain answer needs no Stellar library to read. */
export async function readBalances(address: string): Promise<Balances> {
  const answer = await fetch(`${HORIZON_URL}/accounts/${encodeURIComponent(address)}`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });
  /** A smart wallet has a contract address, which Horizon refuses with 400. */
  if (answer.status === 404 || answer.status === 400) return { xlm: null, usdc: null };
  if (!answer.ok) throw new Error(`Horizon answered ${answer.status}`);
  const { balances } = v.parse(accountSchema, await answer.json());
  const xlm = balances.find(({ asset_type }) => asset_type === "native");
  const usdc = balances.find(
    ({ asset_code, asset_issuer }) => asset_code === "USDC" && asset_issuer === USDC_ISSUER,
  );
  return { xlm: xlm?.balance ?? null, usdc: usdc?.balance ?? null };
}
