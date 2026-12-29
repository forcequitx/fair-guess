import type { Operation } from "@fair-guess/kit/operation";
import { connect } from "@fair-guess/kit/network";
import { toUnits } from "@fair-guess/kit/units";
import type { Wallet } from "@fair-guess/service-kit/wallet";

import { config } from "./config.ts";
import { log, warn } from "./report.ts";

export const chain = connect(config.CONTRACT_ID, config.RPC_URL);

/** The keeper spends 200 to 250 XLM a day on fees and on rent for the records of new markets, so this lasts
    for more than a week without Friendbot. */
const WANTED_XLM = toUnits(2_000);
/** Kept for the fees of results and payments, which take far less. */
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

/** How much of the `wanted` USDC a wallet can supply for new pools, after adding free test money if needed.
    Nothing when the wallet needs its XLM for the fees of results and payments. */
export async function collectMoney(wallet: Wallet, wanted: bigint): Promise<bigint> {
  for (let topUps = 0; ; topUps++) {
    const { xlm, usdc } = await wallet.balances();
    const [fees, pools] = [xlm ?? 0n, usdc ?? 0n];
    if (fees >= WANTED_XLM && pools >= wanted) return wanted;
    if (topUps < MOST_TOP_UPS && Date.now() >= (topUpPausedUntil.get(wallet) ?? 0)) {
      if (await wallet.topUp()) {
        log(`added test money to ${wallet.address}`);
        continue;
      }
      topUpPausedUntil.set(wallet, Date.now() + TOP_UP_PAUSE_MS);
    }
    await warn(`${wallet.address} is low on test money`);
    if (fees < LOWEST_XLM) return 0n;
    return pools < wanted ? pools : wanted;
  }
}
