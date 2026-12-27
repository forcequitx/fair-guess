import { type Balances, readBalances } from "@fair-guess/kit/balances";
import { buyTestUsdc, quoteTestUsdc, requestTestXlm } from "@fair-guess/kit/test-money";
import { toUnits } from "@fair-guess/kit/units";

import { announceChange } from "@/lib/stellar/changes";
import { SWAP_XLM } from "@/lib/stellar/config";
import { sendFromWallet } from "@/lib/stellar/send-from-wallet";
import { problemText } from "@/lib/stellar/send-text";
import type { TestMoneyProgress } from "@/lib/stellar/test-money";

const XLM_KEPT_FOR_FEES = 10;
const ACCOUNT_ATTEMPTS = 15;
const ACCOUNT_POLL_MS = 1_000;

/** Gets test XLM if the account has none, and swaps part of it for test USDC. With `isFirst`, an account
    that already holds test USDC is left as it is. */
export async function fillAccount(
  address: string,
  isFirst: boolean,
  onStep: (step: "xlm" | "usdc") => void,
): Promise<TestMoneyProgress> {
  onStep("xlm");
  let balances = await findBalances(address);
  if (!balances) return { step: "xlm", problem: "Stellar could not be reached. Try again." };
  if (balances.xlm === null) {
    const wasSent = await requestTestXlm(address);
    balances = wasSent ? await waitForAccount(address) : null;
    if (!balances) return { step: "xlm", problem: "The test XLM service did not respond. Try again." };
    announceChange();
  }
  if (isFirst && (balances.usdc ?? 0n) > 0n) return { step: "done", problem: null };

  onStep("usdc");
  if ((balances.xlm ?? 0n) < toUnits(SWAP_XLM + XLM_KEPT_FOR_FEES)) {
    return { step: "usdc", problem: `This swap needs ${SWAP_XLM + XLM_KEPT_FOR_FEES} test XLM.` };
  }
  const quote = await quoteTestUsdc(SWAP_XLM);
  if (quote === null) return { step: "usdc", problem: "The test exchange did not respond. Try again." };
  const outcome = await sendFromWallet(address, buyTestUsdc(address, SWAP_XLM, quote));
  if (outcome.kind === "done") return { step: "done", problem: null };
  /** A swap sent before the page was loaded again takes this one's place, and brings the same money. */
  const hasMoney = isFirst && ((await findBalances(address))?.usdc ?? 0n) > 0n;
  return hasMoney ? { step: "done", problem: null } : { step: "usdc", problem: problemText(outcome.problem) };
}

function findBalances(address: string): Promise<Balances | null> {
  return readBalances(address).catch(() => null);
}

/** A new account takes a few seconds to show up in what the network answers. */
async function waitForAccount(address: string): Promise<Balances | null> {
  for (let attempt = 0; attempt < ACCOUNT_ATTEMPTS; attempt++) {
    const balances = await findBalances(address);
    if (balances?.xlm) return balances;
    await new Promise((resolve) => setTimeout(resolve, ACCOUNT_POLL_MS));
  }
  return null;
}
