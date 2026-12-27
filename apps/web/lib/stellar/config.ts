import * as v from "valibot";

import { PUBLIC_RPC_URL } from "@fair-guess/kit/addresses";

const settings = v.parse(
  v.object({
    contractId: v.pipe(
      v.string("NEXT_PUBLIC_CONTRACT_ID is missing"),
      v.regex(/^C[A-Z2-7]{55}$/, "NEXT_PUBLIC_CONTRACT_ID must be a contract address"),
    ),
    /** The account that opens the markets of Fair Guess itself. Markets of anyone else carry a label. */
    keeperAddress: v.pipe(
      v.string("NEXT_PUBLIC_KEEPER_ADDRESS is missing"),
      v.regex(/^G[A-Z2-7]{55}$/, "NEXT_PUBLIC_KEEPER_ADDRESS must be an account"),
    ),
    rpcUrl: v.optional(v.pipe(v.string(), v.url()), PUBLIC_RPC_URL),
  }),
  {
    contractId: process.env.NEXT_PUBLIC_CONTRACT_ID,
    keeperAddress: process.env.NEXT_PUBLIC_KEEPER_ADDRESS,
    rpcUrl: process.env.NEXT_PUBLIC_RPC_URL,
  },
);

export const CONTRACT_ID = settings.contractId;
export const KEEPER_ADDRESS = settings.keeperAddress;
export const RPC_URL = settings.rpcUrl;
/** Enough test USDC, about $850 when last checked, to try the bill example in full. */
export const SWAP_XLM = 500;
