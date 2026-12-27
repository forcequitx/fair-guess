import * as v from "valibot";

import { contractAddress, readSettings, rpcUrl } from "@fair-guess/service-kit/settings";

export const config = readSettings(
  v.object({
    CONTRACT_ID: contractAddress,
    RPC_URL: rpcUrl,
    DATABASE_PATH: v.pipe(v.string(), v.minLength(1)),
    PORT: v.optional(v.pipe(v.string(), v.digits(), v.transform(Number), v.maxValue(65_535)), "3001"),
  }),
);
