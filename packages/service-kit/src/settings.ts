import { StrKey } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { PUBLIC_RPC_URL } from "@fair-guess/kit/addresses";

/** Building blocks for the settings of a service, which come from environment variables. */

export const contractAddress = v.pipe(
  v.string(),
  v.check((text) => StrKey.isValidContract(text), "must be a contract address"),
);

/** A Stellar secret seed belongs to no network, so this checks only its form; use a key made for this
    testnet service alone. */
export const secretKey = v.pipe(
  v.string(),
  v.check(
    (text) => StrKey.isValidEd25519SecretSeed(text),
    "must be a secret key made only for this testnet service",
  ),
);

export const rpcUrl = v.optional(v.pipe(v.string(), v.url()), PUBLIC_RPC_URL);

/** Stops the service when a setting is missing or wrong. It names the setting and never prints its value. */
export function readSettings<Schema extends v.GenericSchema>(schema: Schema): v.InferOutput<Schema> {
  const parsed = v.safeParse(schema, process.env);
  if (parsed.success) return parsed.output;
  for (const issue of parsed.issues) {
    const name = v.getDotPath(issue) ?? "settings";
    console.error(`${name}: ${issue.type === "check" ? issue.message : "missing or not valid"}`);
  }
  process.exit(1);
}
