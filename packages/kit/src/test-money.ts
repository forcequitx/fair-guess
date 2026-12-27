import { Asset, Operation, type xdr } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { FRIENDBOT_URL, HORIZON_URL } from "./addresses.ts";
import { USDC } from "./network.ts";
import { toNumber, toUnits } from "./units.ts";

/** Free money for testnet: Friendbot gives XLM, and Stellar's own exchange swaps it for USDC. */

const REQUEST_TIMEOUT_MS = 30_000;
/** The price may move this much between looking it up and swapping. */
const LOWEST_SHARE_OF_QUOTE = 0.95;

const pathsSchema = v.object({
  _embedded: v.object({
    records: v.array(v.object({ destination_amount: v.string(), path: v.array(v.unknown()) })),
  }),
});

/** Creates the account with 10,000 test XLM. It also succeeds when the account already exists. */
export async function requestTestXlm(address: string): Promise<boolean> {
  try {
    const answer = await fetch(`${FRIENDBOT_URL}/?addr=${address}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return answer.ok || (await answer.text()).includes("already funded");
  } catch {
    return false;
  }
}

/** How much test USDC the exchange gives for an amount of XLM right now, in the smallest unit. */
export async function quoteTestUsdc(xlm: number): Promise<bigint | null> {
  const query = new URLSearchParams({
    source_asset_type: "native",
    source_amount: xlm.toFixed(7),
    destination_assets: `${USDC.getCode()}:${USDC.getIssuer()}`,
  });
  try {
    const answer = await fetch(`${HORIZON_URL}/paths/strict-send?${query}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!answer.ok) return null;
    const { records } = v.parse(pathsSchema, await answer.json())._embedded;
    const direct = records.find(({ path }) => path.length === 0);
    return direct ? toUnits(Number(direct.destination_amount)) : null;
  } catch {
    return null;
  }
}

/** Lets the account hold USDC and swaps XLM for it, in one transaction. */
export function buyTestUsdc(address: string, xlm: number, quote: bigint): xdr.Operation[] {
  return [
    Operation.changeTrust({ asset: USDC }),
    Operation.pathPaymentStrictSend({
      sendAsset: Asset.native(),
      sendAmount: xlm.toFixed(7),
      destination: address,
      destAsset: USDC,
      destMin: (toNumber(quote) * LOWEST_SHARE_OF_QUOTE).toFixed(7),
      path: [],
    }),
  ];
}
