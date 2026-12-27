import { Asset, Keypair, Operation, TransactionBuilder, type xdr } from "@stellar/stellar-sdk/base";

import { type Balances, readBalances } from "@fair-guess/kit/balances";
import { type Chain, NETWORK_PASSPHRASE, USDC } from "@fair-guess/kit/network";
import type { Result } from "@fair-guess/kit/result";
import { send, type SendProblem, type Sent } from "@fair-guess/kit/send";
import { quoteTestUsdc, requestTestXlm } from "@fair-guess/kit/test-money";
import { toNumber } from "@fair-guess/kit/units";

/** Friendbot gives 10,000 XLM. This part becomes USDC, and most of the rest pays for transactions. */
const XLM_TO_SWAP = 9_000;
const XLM_TO_KEEP = 900;
const LOWEST_SHARE_OF_QUOTE = 0.9;

/** An account whose key this process holds. It sends one transaction at a time. */
export type Wallet = {
  address: string;
  send: (operation: xdr.Operation) => Promise<Result<Sent, SendProblem>>;
  balances: () => Promise<Balances>;
  /** Adds test XLM and test USDC. `false` means that a step failed and can be tried again. */
  topUp: () => Promise<boolean>;
};

export function openWallet(chain: Chain, secret: string): Wallet {
  const key = Keypair.fromSecret(secret);
  const address = key.publicKey();
  const sendFrom = (operation: xdr.Operation) => sendAs(chain, key, [operation]);

  async function topUp(): Promise<boolean> {
    let balances: Balances;
    try {
      balances = await readBalances(address);
    } catch {
      return false;
    }
    if (balances.xlm === null && !(await requestTestXlm(address))) return false;
    if (balances.usdc === null && !(await sendFrom(Operation.changeTrust({ asset: USDC }))).ok) return false;

    /** Friendbot pays each account once, so the money comes through a new account that is used once. */
    const helper = Keypair.random();
    const [isFunded, quote] = await Promise.all([
      requestTestXlm(helper.publicKey()),
      quoteTestUsdc(XLM_TO_SWAP),
    ]);
    if (!isFunded || quote === null) return false;
    const sent = await sendAs(chain, helper, [
      Operation.pathPaymentStrictSend({
        sendAsset: Asset.native(),
        sendAmount: String(XLM_TO_SWAP),
        destination: address,
        destAsset: USDC,
        destMin: (toNumber(quote) * LOWEST_SHARE_OF_QUOTE).toFixed(7),
      }),
      Operation.payment({ destination: address, asset: Asset.native(), amount: String(XLM_TO_KEEP) }),
    ]);
    return sent.ok;
  }

  return { address, send: sendFrom, balances: () => readBalances(address), topUp };
}

function sendAs(chain: Chain, key: Keypair, operations: xdr.Operation[]) {
  return send(chain, {
    source: key.publicKey(),
    operations,
    sign: (text) => {
      const transaction = TransactionBuilder.fromXDR(text, NETWORK_PASSPHRASE);
      transaction.sign(key);
      return Promise.resolve(transaction.toXDR());
    },
  });
}
