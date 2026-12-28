import { Keypair } from "@stellar/stellar-sdk/base";

import { requestTestXlm } from "@fair-guess/kit/test-money";
import { followLedgers } from "@fair-guess/service-kit/ledgers";
import { retryDelay, sleep } from "@fair-guess/service-kit/sleep";
import { openWallet } from "@fair-guess/service-kit/wallet";

import { chain } from "./accounts.ts";
import { openLane } from "./lane.ts";
import { nextHelperJob } from "./price-markets.ts";
import { log } from "./report.ts";

/** Runs instead of `main.ts` where the two keys are missing. It settles price markets and pays everyone, which
    the contract lets any account do. It opens no markets, because each computer would add its own set to
    the contract that all of them share. */

const stopping = new AbortController();
const stop = stopping.signal;
for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => stopping.abort());

const helper = openWallet(chain, Keypair.random().secret());
for (let failures = 1; !stop.aborted && !(await requestTestXlm(helper.address)); failures++) {
  log("Friendbot gave no test XLM for the fees, trying again");
  await sleep(retryDelay(failures), stop);
}

if (!stop.aborted) log(`started without keys, with the throwaway account ${helper.address}`);
const lane = openLane((isResting) => nextHelperJob(helper, isResting), stop);
await Promise.all([followLedgers(chain, lane.onLedger, stop), lane.run()]);
