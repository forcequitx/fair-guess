"use client";

import type { ReactNode } from "react";

import { toNumber } from "@fair-guess/kit/units";

import { SendNotice } from "@/components/trade/SendNotice";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { formatWholeMoney } from "@/lib/format";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { SEND_STAGE_TEXT } from "@/lib/stellar/send-text";
import type { Sending } from "@/lib/stellar/use-send";
import { useWallet } from "@/lib/stellar/wallet";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./SendButton.module.css";

type Props = {
  label: string;
  /** What the money is for, as in "This order needs about $5 more test USDC." */
  purpose: "order" | "pool";
  /** What the wallet pays. `null` while there is nothing to send. */
  cost: bigint | null;
  sending: Pick<Sending, "state" | "cancel">;
  doneText: string;
  onSend: () => Promise<void>;
  /** Notices that stand above the button. */
  children?: ReactNode;
};

/** Sends a transaction that costs test USDC, or leads to the wallet or the money that is still missing. */
export function SendButton({ label, purpose, cost, sending, doneText, onSend, children }: Props) {
  const { state, cancel } = sending;
  const wallet = useWallet();
  const { value: balances } = useOwnBalances();
  const isConnected = wallet.status === "connected";
  const missing = balances && cost !== null ? toNumber(cost - (balances.usdc ?? 0n)) : 0;
  /** While a transaction is on its way, the balance can already be without the money that it takes. */
  const needsMoney = isConnected && missing > 0 && state.kind !== "working";

  function renderButton() {
    if (wallet.status === "reconnecting") {
      return (
        <Button isWide isLarge isBusy>
          Reconnecting the wallet…
        </Button>
      );
    }
    if (!isConnected) {
      return (
        <Button isWide isLarge onClick={openWalletDialog}>
          Connect a wallet
        </Button>
      );
    }
    if (needsMoney) {
      return (
        <Button isWide isLarge onClick={openWalletDialog}>
          Add test money
        </Button>
      );
    }
    return (
      <Button
        isWide
        isLarge
        isBusy={state.kind === "working"}
        disabled={cost === null}
        onClick={() => void onSend()}
      >
        {state.kind === "working" ? SEND_STAGE_TEXT[state.stage] : label}
      </Button>
    );
  }

  return (
    <div className={styles.action}>
      {children}
      {needsMoney && (
        <Notice tone="warning" isLive>
          <p>
            This {purpose} needs about {formatWholeMoney(Math.ceil(missing))} more test USDC.
          </p>
        </Notice>
      )}
      {renderButton()}
      {/** Some wallets say nothing when their window is closed. The test wallet signs at once. */}
      {isConnected && wallet.kind === "own" && state.kind === "working" && state.stage === "signing" && (
        <Button variant="secondary" isWide onClick={cancel}>
          Cancel
        </Button>
      )}
      <SendNotice state={state} doneText={doneText} />
    </div>
  );
}
