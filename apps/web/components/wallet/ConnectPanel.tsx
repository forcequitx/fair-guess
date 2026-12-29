"use client";

import { FlaskIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { WalletList } from "@/components/wallet/WalletList";
import { readTestKey } from "@/lib/stellar/test-key";
import { startTestWallet } from "@/lib/stellar/test-money";
import { openWallet } from "@/lib/stellar/wallet";
import type { WalletOption } from "@/lib/stellar/wallet-kit";
import { closeWalletDialog } from "@/lib/wallet-dialog";

import styles from "./WalletDialog.module.css";

/** A ready-made test wallet, or any Stellar wallet that the visitor already has. */
export function ConnectPanel() {
  const [asked, setAsked] = useState<WalletOption | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [hasTestWallet] = useState(() => readTestKey() !== null);

  async function connect(wallet: WalletOption): Promise<void> {
    setAsked(wallet);
    setProblem(null);
    const answer = await openWallet(wallet.id, wallet.name);
    if (!answer.ok && answer.error === "replaced") return;
    setAsked(null);
    if (answer.ok) closeWalletDialog();
    else {
      setProblem(`${wallet.name} did not share an address. Unlock it, allow the connection and try again.`);
    }
  }

  /** Once the wallet is open, its own steps take the place of this panel. */
  async function openTest(): Promise<void> {
    setIsOpening(true);
    setAsked(null);
    setProblem(null);
    try {
      if (!(await startTestWallet())) {
        setProblem(
          "This browser blocks storage, so it could not keep a test wallet. Allow storage for this site and try again.",
        );
      }
    } catch {
      setProblem("The test wallet could not be opened. Check the internet connection and try again.");
    }
    setIsOpening(false);
  }

  return (
    <div className={styles.stack}>
      <section className={styles.test}>
        <div>
          <h3>
            <FlaskIcon size={22} weight="fill" aria-hidden />
            Test wallet
          </h3>
          <p className={styles.muted}>
            Created in this browser and filled with free test money. No installation or sign-up.
          </p>
        </div>
        <Button isWide isBusy={isOpening} onClick={() => void openTest()}>
          {hasTestWallet ? "Open the test wallet" : "Create a test wallet"}
        </Button>
      </section>
      <p className={styles.or}>or connect a Stellar wallet, set to Testnet</p>
      <WalletList asked={asked} isPaused={isOpening} onChoose={(wallet) => void connect(wallet)} />
      {problem && (
        <Notice tone="bad" isLive>
          <p>{problem}</p>
        </Notice>
      )}
    </div>
  );
}
