import {
  scValToNative,
  StrKey,
  type Transaction,
  TransactionBuilder,
  type xdr,
} from "@stellar/stellar-sdk/base";
import { Api, assembleTransaction } from "@stellar/stellar-sdk/rpc";

import { type ContractError, readContractError } from "./contract-error.ts";
import { type Chain, NETWORK_PASSPHRASE, USDC } from "./network.ts";
import type { Result } from "./result.ts";

/** Signs a transaction, given and returned as base64 text. It rejects when the owner declines. */
export type Sign = (transaction: string) => Promise<string>;

export type SendStage = "preparing" | "signing" | "confirming";

export type SendProblem =
  /** The contract refused in the simulation, so nothing was sent. */
  | { kind: "refused"; reason: ContractError }
  | { kind: "declined" }
  | { kind: "no-account" }
  | { kind: "not-enough-xlm" }
  /** The wallet gave no answer while the transaction was valid. */
  | { kind: "no-signature" }
  /** The network could not be reached before anything was sent. */
  | { kind: "unreachable" }
  /** The network turned the transaction away, for example while another one of the account is on its way. */
  | { kind: "not-accepted" }
  /** The transaction was not included in time and no longer can be. */
  | { kind: "expired" }
  /** The network included the transaction, but it changed nothing. */
  | { kind: "failed"; hash: string }
  /** The transaction may still land. It must not be sent again. */
  | { kind: "unconfirmed"; hash: string };

/** `value` is what the contract returned, or `null` without a call. */
export type Sent = { hash: string; value: unknown };

export type SendOptions = {
  source: string;
  operations: xdr.Operation[];
  sign: Sign;
  onStage?: (stage: SendStage) => void;
  /** Ends the wait for the signature, as if the owner had declined. Later stages take no notice of it. */
  cancel?: AbortSignal | undefined;
};

/** In stroops for each operation. The usual fee is 100, and only what is needed is charged. */
const HIGHEST_FEE = "100000";
const VALID_SECONDS = 120;
/** The same call may take a little more work when it lands, because the price has moved by then. */
const EXTRA_INSTRUCTIONS = { cpuInstructions: 3_000_000 };
const ATTEMPTS = 3;
/** A question that took longer than this is not asked again, or the reader would wait for a minute. */
const ASK_AGAIN_MS = 10_000;
const POLL_MS = 1_500;
const GIVE_UP_AFTER_MS = (VALID_SECONDS + 60) * 1000;

/** Builds, simulates, signs and sends one transaction, then waits until its result is certain. */
export async function send(chain: Chain, options: SendOptions): Promise<Result<Sent, SendProblem>> {
  const { onStage = () => {} } = options;
  onStage("preparing");
  const prepared = await prepare(chain, options);
  if (!prepared.ok) return prepared;

  onStage("signing");
  let signed: Transaction | null;
  try {
    signed = await signInTime(prepared.value, options);
  } catch {
    return { ok: false, error: { kind: "declined" } };
  }
  if (!signed) return { ok: false, error: { kind: "no-signature" } };

  onStage("confirming");
  const refusal = await submit(chain, signed);
  if (refusal) return { ok: false, error: refusal };
  return confirm(chain, signed);
}

async function prepare(chain: Chain, options: SendOptions): Promise<Result<Transaction, SendProblem>> {
  let account;
  try {
    account = await ask(() => chain.server.getAccount(options.source));
  } catch (error) {
    return { ok: false, error: { kind: isMissing(error) ? "no-account" : "unreachable" } };
  }
  const builder = new TransactionBuilder(account, {
    fee: HIGHEST_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  for (const operation of options.operations) builder.addOperation(operation);
  const transaction = builder.setTimeout(VALID_SECONDS).build();
  const [first] = transaction.operations;
  if (first?.type !== "invokeHostFunction") return { ok: true, value: transaction };

  let simulation;
  try {
    simulation = await ask(() => chain.server.simulateTransaction(transaction, EXTRA_INSTRUCTIONS));
  } catch {
    return { ok: false, error: { kind: "unreachable" } };
  }
  if (Api.isSimulationError(simulation)) {
    const { error, events } = simulation;
    const reason = isFromToken(events) ? "TokenRefused" : readContractError(error);
    return { ok: false, error: { kind: "refused", reason } };
  }
  return { ok: true, value: assembleTransaction(transaction, simulation).build() };
}

/** Asks the network something that changes nothing, and asks again when the answer is lost. */
async function ask<Answer>(question: () => Promise<Answer>): Promise<Answer> {
  const startedAt = Date.now();
  for (let attempt = 1; ; attempt++) {
    try {
      return await question();
    } catch (error) {
      const isLate = Date.now() - startedAt > ASK_AGAIN_MS;
      if (isMissing(error) || isLate || attempt === ATTEMPTS) throw error;
    }
    await wait(attempt * POLL_MS + Math.random() * 500);
  }
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && /not found/i.test(error.message);
}

/** The USDC contract and the market contract use the same numbers for different errors, such as 10 and 13.
    Only the event of an error names the contract that it comes from. */
function isFromToken(events: readonly xdr.DiagnosticEvent[]): boolean {
  const token = USDC.contractId(NETWORK_PASSPHRASE);
  return events.some(({ event: { contractId, body } }) => {
    const [, cause] = body.v0.topics;
    const isRefusal = cause?.type === "scvError" && cause.error.type === "sceContract";
    return isRefusal && contractId !== null && StrKey.encodeContract(contractId.toBytes()) === token;
  });
}

/** `null` when no signature came while the transaction was valid. Some wallets give no answer when their
    window is closed. A signature that comes later is not used. */
async function signInTime(
  transaction: Transaction,
  { sign, cancel }: Pick<SendOptions, "sign" | "cancel">,
): Promise<Transaction | null> {
  const timeLeft = Number(transaction.timeBounds?.maxTime) * 1000 - Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const end = new Promise<null>((resolve, reject) => {
    timer = setTimeout(() => resolve(null), timeLeft);
    cancel?.addEventListener("abort", () => reject(new Error("canceled")), { once: true });
  });
  try {
    return await Promise.race([sign(transaction.toXDR()).then(fromText), end]);
  } finally {
    clearTimeout(timer);
  }
}

/** Returns a problem only when the transaction can no longer land. Sending the same one twice is harmless. */
async function submit(chain: Chain, transaction: Transaction): Promise<SendProblem | null> {
  let mayHaveArrived = false;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const answer = await chain.server.sendTransaction(transaction);
      if (answer.status === "PENDING" || answer.status === "DUPLICATE") return null;
      if (answer.status === "ERROR") {
        if (mayHaveArrived) return null;
        const cause = answer.errorResult?.result.type;
        if (cause === "txInsufficientBalance") return { kind: "not-enough-xlm" };
        return { kind: cause === "txTooLate" ? "expired" : "not-accepted" };
      }
    } catch {
      mayHaveArrived = true;
    }
    await wait(attempt * POLL_MS + Math.random() * 500);
  }
  return mayHaveArrived ? null : { kind: "not-accepted" };
}

async function confirm(chain: Chain, transaction: Transaction): Promise<Result<Sent, SendProblem>> {
  const hash = toHex(transaction.hash());
  const lastValidSecond = Number(transaction.timeBounds?.maxTime);
  const giveUpAt = Date.now() + GIVE_UP_AFTER_MS;
  while (Date.now() < giveUpAt) {
    await wait(POLL_MS);
    let answer;
    try {
      answer = await chain.server.getTransaction(hash);
    } catch {
      continue;
    }
    if (answer.status === Api.GetTransactionStatus.SUCCESS) {
      const value: unknown = answer.returnValue ? scValToNative(answer.returnValue) : null;
      return { ok: true, value: { hash, value } };
    }
    if (answer.status === Api.GetTransactionStatus.FAILED)
      return { ok: false, error: { kind: "failed", hash } };
    if (Number(answer.latestLedgerCloseTime) > lastValidSecond)
      return { ok: false, error: { kind: "expired" } };
  }
  return { ok: false, error: { kind: "unconfirmed", hash } };
}

function fromText(text: string): Transaction {
  const transaction = TransactionBuilder.fromXDR(text, NETWORK_PASSPHRASE);
  if ("innerTransaction" in transaction) throw new Error("a wallet must return the transaction it was given");
  return transaction;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
