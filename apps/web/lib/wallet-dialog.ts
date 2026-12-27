import { clearTestMoney, testMoney } from "@/lib/stellar/test-money";
import { createStore } from "@/lib/store";

/** Whether the pop-up for the wallet is open. There is one for the whole app, and any button opens it. */
export const isWalletDialogOpen = createStore(false);

export function openWalletDialog(): void {
  /** Work that goes on or failed is shown again. A message about money that arrived is not. */
  if (testMoney.read().step === "done") clearTestMoney();
  isWalletDialogOpen.write(true);
}

export function closeWalletDialog(): void {
  isWalletDialogOpen.write(false);
}
