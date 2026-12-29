import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk/base";

import { NETWORK_PASSPHRASE } from "@fair-guess/kit/network";

import { readTestKey, saveTestKey } from "@/lib/stellar/test-key";

/** A throwaway key for testnet. It is made in this browser, stays here and never signs anything else. */

/** Opens the test wallet of this browser, or makes one, and returns its address. `null` when the browser
    does not keep the key, because the money in the wallet would be lost with the page. */
export function createTestWallet(): string | null {
  const key = readKey() ?? Keypair.random();
  return saveTestKey(key.secret()) ? key.publicKey() : null;
}

export function signWithTestWallet(text: string): string {
  const key = readKey();
  if (!key) throw new Error("the test wallet is gone");
  const transaction = TransactionBuilder.fromXDR(text, NETWORK_PASSPHRASE);
  transaction.sign(key);
  return transaction.toXDR();
}

function readKey(): Keypair | null {
  const secret = readTestKey();
  if (!secret) return null;
  try {
    return Keypair.fromSecret(secret);
  } catch {
    return null;
  }
}
