import { Asset, Networks } from "@stellar/stellar-sdk/base";
import { Server } from "@stellar/stellar-sdk/rpc";

import { USDC_ISSUER } from "./addresses.ts";

export const NETWORK_PASSPHRASE = Networks.TESTNET;

export const USDC = new Asset("USDC", USDC_ISSUER);

const REQUEST_TIMEOUT_MS = 20_000;

/** The network connection, and the address of the market contract. */
export type Chain = { server: Server; contractId: string };

export function connect(contractId: string, rpcUrl: string): Chain {
  return { server: new Server(rpcUrl, { timeout: REQUEST_TIMEOUT_MS }), contractId };
}
