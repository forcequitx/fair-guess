import type { Operation } from "@fair-guess/kit/operation";
import { connect } from "@fair-guess/kit/network";
import { toUnits } from "@fair-guess/kit/units";
import { openWallet, type Wallet } from "@fair-guess/service-kit/wallet";

import { config } from "./config.ts";
import { log, warn } from "./report.ts";

export const chain = connect(config.CONTRACT_ID, config.RPC_URL);
export const keeper = openWallet(chain, config.KEEPER_SECRET);
export const resolver = openWallet(chain, config.RESOLVER_SECRET);

/** Enough for several days of fees and of rent for the records of new markets. */
const LOWEST_XLM = toUnits(200);
const MOST_TOP_UPS = 3;
/** Friendbot and the test exchange are free services, so they get some time after a failure. */
const TOP_UP_PAUSE_MS = 2 * 60_000;
const topUpPausedUntil = new Map<Wallet, number>();

const FAILURES_BEFORE_WARNING = 5;
const failuresInARow = new Map<Wallet, number>();

export async function perform(wallet: Wallet, text: string, operation: Operation) {
  const sent = await wallet.send(operation);
  if (sent.ok) {
    failuresInARow.delete(wallet);
    log(`${text} (${sent.value.hash})`);
  } else if (sent.error.kind === "refused") {
    log(`not done: ${text} (${sent.error.reason})`);
  } else {
    const failures = (failuresInARow.get(wallet) ?? 0) + 1;
    failuresInARow.set(wallet, failures);
    log(`not done: ${text} (${sent.error.kind})`);
    if (failures >= FAILURES_BEFORE_WARNING) {
      await warn(`the last transactions of ${wallet.address} all failed`);
    }
  }
  return sent;
}

/** Makes sure that a wallet can pay fees and supply a pool of `usdc`, with free test money if needed. */
export async function hasMoney(wallet: Wallet, usdc: bigint): Promise<boolean> {
  for (let topUps = 0; ; topUps++) {
    const balances = await wallet.balances();
    if ((balances.xlm ?? 0n) >= LOWEST_XLM && (balances.usdc ?? -1n) >= usdc) return true;
    if (topUps === MOST_TOP_UPS || Date.now() < (topUpPausedUntil.get(wallet) ?? 0)) break;
    if (!(await wallet.topUp())) {
      topUpPausedUntil.set(wallet, Date.now() + TOP_UP_PAUSE_MS);
      break;
    }
    log(`added test money to ${wallet.address}`);
  }
  await warn(`${wallet.address} is low on test money`);
  return false;
}
