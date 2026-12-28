import { StrKey } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { contractAddress, readSettings, rpcUrl } from "@fair-guess/service-kit/settings";

const accountAddress = v.pipe(
  v.string(),
  v.check((text) => StrKey.isValidEd25519PublicKey(text), "must be an account address"),
);

export const config = readSettings(
  v.object({
    CONTRACT_ID: contractAddress,
    /** The account that opens the markets of Fair Guess itself; its markets lead the list. */
    KEEPER_ADDRESS: accountAddress,
    RPC_URL: rpcUrl,
    DATABASE_PATH: v.pipe(v.string(), v.minLength(1)),
    PORT: v.optional(v.pipe(v.string(), v.digits(), v.transform(Number), v.maxValue(65_535)), "3001"),
  }),
);
