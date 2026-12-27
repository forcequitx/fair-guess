"use client";

import { useEffect } from "react";

import { Dialog } from "@/components/ui/Dialog";
import { AccountPanel } from "@/components/wallet/AccountPanel";
import { ConnectPanel } from "@/components/wallet/ConnectPanel";
import { TestWalletSteps } from "@/components/wallet/TestWalletSteps";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { startTestWallet } from "@/lib/stellar/test-money";
import { useTestMoney } from "@/lib/stellar/use-test-money";
import { useWallet } from "@/lib/stellar/wallet";
import { useStore } from "@/lib/use-store";
import { closeWalletDialog, isWalletDialogOpen } from "@/lib/wallet-dialog";

/** Connects a wallet, or shows the connected one. The layout has the only one, so it stays while the
    wallet changes and while the visitor goes to another page. */
export function WalletDialog() {
  const isOpen = useStore(isWalletDialogOpen);
  const wallet = useWallet();
  const { value: balances } = useOwnBalances();
  const money = useTestMoney(wallet.status === "connected" ? wallet.address : null);

  /** A test wallet that cannot hold USDC yet was left while it was being filled, for example by a reload. */
  const isUnfinished =
    wallet.status === "connected" && wallet.kind === "test" && balances?.usdc === null && !money;
  useEffect(() => {
    /** When this fails, the "Add funds" button is still there, and the next visit tries again. */
    if (isUnfinished) startTestWallet().catch(() => {});
  }, [isUnfinished]);

  if (!isOpen) return null;
  if (wallet.status !== "connected") {
    return (
      <Dialog title="Connect" onClose={closeWalletDialog}>
        <ConnectPanel />
      </Dialog>
    );
  }
  if (money?.isFirst) {
    return (
      <Dialog title="Test wallet" onClose={closeWalletDialog}>
        <TestWalletSteps money={money} address={wallet.address} />
      </Dialog>
    );
  }
  return (
    <Dialog title="Wallet" onClose={closeWalletDialog}>
      <AccountPanel key={wallet.address} wallet={wallet} />
    </Dialog>
  );
}
