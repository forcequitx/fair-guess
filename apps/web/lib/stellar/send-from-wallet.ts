import type { Operation } from "@fair-guess/kit/operation";
import { send, type SendProblem, type SendStage, type Sent } from "@fair-guess/kit/send";

import { announceChange } from "@/lib/stellar/changes";
import { chain } from "@/lib/stellar/chain";
import { currentAddress, readySigner, type Signer, type SignerProblem } from "@/lib/stellar/wallet";

export type SendOutcome =
  ({ kind: "done" } & Sent) | { kind: "problem"; problem: SendProblem | { kind: SignerProblem } };

/** The last transaction of each account in this tab. */
const lastSent = new Map<string, Promise<unknown>>();

/** The network numbers the transactions of an account and accepts each number once, so two that are made at
    the same time cannot both arrive. */
function inTurn<Value>(address: string, work: () => Promise<Value>): Promise<Value> {
  const before = lastSent.get(address) ?? Promise.resolve();
  const turn = before.then(work, work);
  lastSent.set(address, turn);
  return turn;
}

/** Sends one transaction from the connected wallet, which must still be the one with this address. It waits
    until the earlier ones of the account have ended. */
export async function sendFromWallet(
  address: string,
  operations: Operation[],
  onStage: (stage: SendStage) => void = () => {},
  cancel?: AbortSignal,
): Promise<SendOutcome> {
  /** The code of the wallet is loaded here, which fails without a connection. */
  const signer = await readySigner().catch(() => null);
  if (!signer) return { kind: "problem", problem: { kind: "unreachable" } };
  if (!signer.ok) return { kind: "problem", problem: { kind: signer.error } };
  if (signer.value.address !== address) return { kind: "problem", problem: { kind: "wrong-signer" } };
  return inTurn(address, () => sendWith(signer.value, operations, onStage, cancel));
}

/** A page that is reloaded can no longer say how its transaction ended. */
function askBeforeLeaving(event: BeforeUnloadEvent): void {
  event.preventDefault();
}

async function sendWith(
  { address, sign, problem }: Signer,
  operations: Operation[],
  onStage: (stage: SendStage) => void,
  cancel: AbortSignal | undefined,
): Promise<SendOutcome> {
  if (currentAddress() !== address) return { kind: "problem", problem: { kind: "disconnected" } };
  window.addEventListener("beforeunload", askBeforeLeaving);
  const sent = await send(chain, { source: address, operations, sign, onStage, cancel }).finally(() =>
    window.removeEventListener("beforeunload", askBeforeLeaving),
  );
  /** After a failed transaction the numbers on the page may be old as well. */
  announceChange();
  if (sent.ok) return { kind: "done", ...sent.value };
  const cause = problem();
  return { kind: "problem", problem: cause ? { kind: cause } : sent.error };
}
