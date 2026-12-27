import {
  Account,
  Address,
  Contract,
  Keypair,
  Operation,
  SorobanDataBuilder,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk/base";
import { Api } from "@stellar/stellar-sdk/rpc";

import { type Chain, NETWORK_PASSPHRASE } from "@fair-guess/kit/network";

type Call = { name: string; args: xdr.ScVal[] };

const RESOURCE_FEE = 20_000_000;
const POLL_MS = 1_500;
const MOST_POLLS = 40;

/** Sends a call that the contract refuses. Wallets stop at the failed simulation, so this names the
    records itself and sends the transaction anyway, which leaves a public trace of the refusal. */
export async function sendRefused(
  chain: Chain,
  key: Keypair,
  call: Call,
  records: { readOnly: xdr.LedgerKey[]; readWrite: xdr.LedgerKey[] },
): Promise<{ hash: string; wasRefused: boolean }> {
  const contract = Address.fromString(chain.contractId);
  const invocation = new xdr.InvokeContractArgs({
    contractAddress: contract.toScAddress(),
    functionName: call.name,
    args: call.args,
  });
  const operation = Operation.invokeContractFunction({
    contract: chain.contractId,
    function: call.name,
    args: call.args,
    auth: [
      new xdr.SorobanAuthorizationEntry({
        credentials: xdr.SorobanCredentials.sorobanCredentialsSourceAccount(),
        rootInvocation: new xdr.SorobanAuthorizedInvocation({
          function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(invocation),
          subInvocations: [],
        }),
      }),
    ],
  });
  const resources = new SorobanDataBuilder()
    .setReadOnly(records.readOnly)
    .setReadWrite(records.readWrite)
    .setResources(100_000_000, 200_000, 20_000)
    .setResourceFee(RESOURCE_FEE);
  const transaction = new TransactionBuilder(await chain.server.getAccount(key.publicKey()), {
    fee: String(RESOURCE_FEE + 100_000),
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setSorobanData(resources.build())
    .setTimeout(60)
    .build();
  transaction.sign(key);

  const sent = await chain.server.sendTransaction(transaction);
  if (sent.status !== "PENDING") throw new Error(`${call.name} was not accepted: ${sent.status}`);
  for (let poll = 0; poll < MOST_POLLS; poll++) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    const answer = await chain.server.getTransaction(sent.hash);
    if (answer.status === Api.GetTransactionStatus.NOT_FOUND) continue;
    return { hash: sent.hash, wasRefused: answer.status === Api.GetTransactionStatus.FAILED };
  }
  throw new Error(`${call.name} did not land in time`);
}

/** The records that settling a market reads, which refunding reads too. `null` until it can be settled. */
export async function settlingRecords(chain: Chain, marketId: number): Promise<xdr.LedgerKey[] | null> {
  const caller = new Account(Keypair.random().publicKey(), "0");
  const transaction = new TransactionBuilder(caller, { fee: "100", networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(new Contract(chain.contractId).call("settle", xdr.ScVal.scvU32(marketId)))
    .setTimeout(30)
    .build();
  const simulation = await chain.server.simulateTransaction(transaction);
  if (Api.isSimulationError(simulation)) return null;
  const { transactionData } = simulation;
  return [...transactionData.getReadOnly(), ...transactionData.getReadWrite()];
}

/** The records that every call reads: the contract's settings and its code. */
export async function contractRecords(chain: Chain): Promise<xdr.LedgerKey[]> {
  const instance = new Contract(chain.contractId).getFootprint();
  const { entries } = await chain.server.getLedgerEntries(instance);
  const [entry] = entries;
  if (entry?.val.type !== "contractData" || entry.val.contractData.val.type !== "scvContractInstance") {
    throw new Error("the contract does not exist");
  }
  const { executable } = entry.val.contractData.val.instance;
  if (executable.type !== "contractExecutableWasm") throw new Error("the contract has no code");
  const code = xdr.LedgerKey.contractCode(new xdr.LedgerKeyContractCode({ hash: executable.wasmHash }));
  return [instance, code];
}
