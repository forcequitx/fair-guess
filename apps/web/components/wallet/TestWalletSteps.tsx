"use client";

import { CheckCircleIcon, CircleIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

import { BusyIcon } from "@/components/ui/BusyIcon";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { AccountPicture } from "@/components/wallet/AccountPicture";
import { formatMoney, shortAddress } from "@/lib/format";
import { SWAP_XLM } from "@/lib/stellar/config";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { startTestWallet, type TestMoney } from "@/lib/stellar/test-money";
import { closeWalletDialog } from "@/lib/wallet-dialog";

import styles from "./TestWalletSteps.module.css";

const STEPS = [
  { title: "Create a wallet", text: "A key made for testing, stored in this browser only" },
  { title: "Receive test XLM", text: "Free coins from the Stellar test network" },
  { title: "Swap for test USDC", text: `${SWAP_XLM} XLM become the test dollars used in every market` },
];
/** How many steps are done while each part of the work runs. */
const STEPS_DONE = { xlm: 1, usdc: 2, done: 3 };

type StepState = "done" | "working" | "failed" | "waiting";

const ICONS: Record<StepState, ReactNode> = {
  done: <CheckCircleIcon size={28} weight="fill" aria-label="Done" />,
  working: <BusyIcon size={28} label="In progress" />,
  failed: <WarningCircleIcon size={28} weight="fill" aria-label="Failed" />,
  waiting: <CircleIcon size={28} aria-label="Waiting" />,
};

/** A new test wallet and how far its money is. */
export function TestWalletSteps({ money, address }: { money: TestMoney; address: string }) {
  const { value: balances } = useOwnBalances();
  const doneCount = STEPS_DONE[money.step];

  function stateOf(step: number): StepState {
    if (step < doneCount) return "done";
    if (step > doneCount) return "waiting";
    return money.problem ? "failed" : "working";
  }

  return (
    <>
      <div className={styles.wallet}>
        <AccountPicture address={address} isLarge />
        <div>
          <p className={styles.title}>{shortAddress(address)}</p>
          <p className={styles.text}>Stellar testnet</p>
        </div>
        <div className={styles.cash}>
          <p className={styles.amount}>{formatMoney(balances?.usdc ?? 0n)}</p>
          <p className={styles.text}>Test USDC</p>
        </div>
      </div>
      <ol className={styles.steps} aria-live="polite">
        {STEPS.map(({ title, text }, i) => (
          <li key={title} className={`${styles.step} ${styles[stateOf(i)]}`}>
            {ICONS[stateOf(i)]}
            <div>
              <p className={styles.title}>{title}</p>
              <p className={styles.text}>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className={styles.end}>
        {money.problem && (
          <Notice tone="bad" isLive>
            <p>{money.problem}</p>
          </Notice>
        )}
        {money.problem ? (
          <Button isWide isLarge onClick={() => void startTestWallet()}>
            Try again
          </Button>
        ) : (
          <Button isWide isLarge isBusy={money.isBusy} onClick={closeWalletDialog}>
            {money.isBusy ? "Preparing the wallet…" : "Start trading"}
          </Button>
        )}
      </div>
    </>
  );
}
