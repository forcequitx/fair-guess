import { currentAddress, openTestWallet } from "@/lib/stellar/wallet";
import { createStore } from "@/lib/store";

/** Free test money for an account. The work goes on when the pop-up that shows it closes. */

export type TestMoneyProgress = {
  step: "xlm" | "usdc" | "done";
  /** Set when the step failed. Starting again continues from there. */
  problem: string | null;
};

export type TestMoney = TestMoneyProgress & {
  /** The account that receives the money. `null` before the first time. */
  address: string | null;
  /** Whether the money is the start of a test wallet, and not an addition to any wallet. */
  isFirst: boolean;
  isBusy: boolean;
};

const NOTHING: TestMoney = { address: null, isFirst: false, step: "xlm", problem: null, isBusy: false };
const NOT_LOADED = { step: "xlm", problem: "The page could not load a part of itself. Try again." } as const;

export const testMoney = createStore(NOTHING);

/** Opens the test wallet of this browser, or makes one, and fills it unless it already holds test USDC.
    `false` when the browser does not keep its key. Rejects when the code for it could not be loaded. */
export async function startTestWallet(): Promise<boolean> {
  const address = await openTestWallet();
  if (address === null) return false;
  await fill(address, true);
  return true;
}

/** Swaps once more, however much the account holds. */
export async function getMoreTestMoney(address: string): Promise<void> {
  await fill(address, false);
}

export function clearTestMoney(): void {
  if (!testMoney.read().isBusy) testMoney.write(NOTHING);
}

async function fill(address: string, isFirst: boolean): Promise<void> {
  const before = testMoney.read();
  if (before.isBusy && before.address === address) return;
  const show = (progress: TestMoneyProgress, isBusy: boolean) => {
    if (currentAddress() === address) testMoney.write({ address, isFirst, isBusy, ...progress });
    else if (testMoney.read().address === address) testMoney.write(NOTHING);
  };
  show({ step: "xlm", problem: null }, true);
  const end = await import("@/lib/stellar/fill-account").then(
    ({ fillAccount }) => fillAccount(address, isFirst, (step) => show({ step, problem: null }, true)),
    () => NOT_LOADED,
  );
  show(end, false);
}
