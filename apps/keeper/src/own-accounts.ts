import { openWallet } from "@fair-guess/service-kit/wallet";

import { chain } from "./accounts.ts";
import { readKeys } from "./config.ts";

/** The two accounts of Fair Guess. Importing this file stops a program that has no keys. */

const { KEEPER_SECRET, RESOLVER_SECRET } = readKeys();

export const keeper = openWallet(chain, KEEPER_SECRET);
export const resolver = openWallet(chain, RESOLVER_SECRET);
