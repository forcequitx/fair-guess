import {
  Account,
  Contract,
  scValToNative,
  StrKey,
  TransactionBuilder,
  type xdr,
} from "@stellar/stellar-sdk/base";
import { Api } from "@stellar/stellar-sdk/rpc";

import { type Chain, NETWORK_PASSPHRASE } from "./network.ts";
import type { Result } from "./result.ts";

/** A simulation needs the name of an account but never uses the account. */
const NOBODY = StrKey.encodeEd25519PublicKey(new Uint8Array(32));

/** Asks a contract without sending anything. The error is the text of a refusal. */
export async function trySimulate(
  chain: Chain,
  name: string,
  args: xdr.ScVal[],
): Promise<Result<unknown, string>> {
  const transaction = new TransactionBuilder(new Account(NOBODY, "0"), {
    fee: "100",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(new Contract(chain.contractId).call(name, ...args))
    .setTimeout(30)
    .build();
  const answer = await chain.server.simulateTransaction(transaction);
  if (Api.isSimulationError(answer)) return { ok: false, error: answer.error };
  if (!answer.result) throw new Error(`${name} gave no result`);
  return { ok: true, value: scValToNative(answer.result.retval) };
}

/** For questions a contract never refuses. */
export async function simulate(chain: Chain, name: string, args: xdr.ScVal[]): Promise<unknown> {
  const answer = await trySimulate(chain, name, args);
  if (!answer.ok) throw new Error(`${name} failed: ${answer.error}`);
  return answer.value;
}
