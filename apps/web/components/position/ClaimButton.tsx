"use client";

import { HandCoinsIcon } from "@phosphor-icons/react/ssr";

import { SendNotice } from "@/components/trade/SendNotice";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { SHORT_STAGE_TEXT } from "@/lib/stellar/send-text";
import { useSend } from "@/lib/stellar/use-send";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./ClaimButton.module.css";

type Props = {
  marketId: number;
  /** Hides the button and keeps the message of the payment that was just made. */
  isPaid?: boolean;
};

/** Collects what a finished market owes the connected trader. Its message takes the whole width below. */
export function ClaimButton({ marketId, isPaid = false }: Props) {
  const { value: balances } = useOwnBalances();
  const { state, run } = useSend();
  const isBusy = state.kind === "working";
  /** The contract keeps a payout that the wallet cannot take, and its call still succeeds. */
  const canReceive = balances?.usdc !== null;

  function renderButton() {
    if (!canReceive) {
      return (
        <Button isWide onClick={openWalletDialog}>
          Add test money
        </Button>
      );
    }
    return (
      <Button
        isWide
        icon={<HandCoinsIcon size={16} aria-hidden />}
        isBusy={isBusy}
        onClick={() => void run(({ claim }, trader) => [claim(CONTRACT_ID, marketId, trader)])}
      >
        {isBusy ? SHORT_STAGE_TEXT[state.stage] : "Collect"}
      </Button>
    );
  }

  return (
    <div className={styles.inRow}>
      <div className={styles.button}>{!isPaid && renderButton()}</div>
      <div className={styles.notice}>
        {!isPaid && !canReceive ? (
          <Notice tone="warning">
            <p>This wallet does not accept test USDC yet. Add test money first, then collect the payout.</p>
          </Notice>
        ) : (
          <SendNotice state={state} doneText="Payout received in the wallet." />
        )}
      </div>
    </div>
  );
}
