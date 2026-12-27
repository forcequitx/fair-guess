import * as v from "valibot";

import { contractAddress, readSettings, rpcUrl, secretKey } from "@fair-guess/service-kit/settings";

export const config = readSettings(
  v.object({
    CONTRACT_ID: contractAddress,
    RPC_URL: rpcUrl,
    /** Opens price markets, settles and pays. */
    KEEPER_SECRET: secretKey,
    /** Opens event markets and posts their results. The contract accepts these from no other account. */
    RESOLVER_SECRET: secretKey,
    /** Receives `{ "content": "…" }`, the format of a Discord webhook. Without it, warnings are only logged. */
    WARNING_URL: v.optional(v.pipe(v.string(), v.url())),
  }),
);
