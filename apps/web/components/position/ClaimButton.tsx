"use client";

import { HandCoinsIcon } from "@phosphor-icons/react/ssr";

import { SendNotice } from "@/components/trade/SendNotice";
import { Button } from "@/components/ui/Button";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { SEND_STAGE_TEXT, SHORT_STAGE_TEXT } from "@/lib/stellar/send-text";
import { useSend } from "@/lib/stellar/use-send";

import styles from "./ClaimButton.module.css";

type Props = {
  marketId: number;
  /** In a list, the button is small and its message takes the whole width below. */
  isInRow?: boolean;
  /** Hides the button and keeps the message of the payment that was just made. */
  isPaid?: boolean;
};

/** Collects what a finished market owes the connected trader. */
export function ClaimButton({ marketId, isInRow = false, isPaid = false }: Props) {
  const { state, run } = useSend();
  const isBusy = state.kind === "working";
  const text = isInRow ? "Collect" : "Collect payout";
  const stageText = isInRow ? SHORT_STAGE_TEXT : SEND_STAGE_TEXT;
  return (
    <div className={isInRow ? styles.inRow : styles.actions}>
      <div className={styles.button}>
        {!isPaid && (
          <Button
            isWide
            icon={<HandCoinsIcon size={isInRow ? 16 : 20} aria-hidden />}
            isBusy={isBusy}
            onClick={() => void run(({ claim }, trader) => [claim(CONTRACT_ID, marketId, trader)])}
          >
            {isBusy ? stageText[state.stage] : text}
          </Button>
        )}
      </div>
      <div className={styles.notice}>
        <SendNotice state={state} doneText="Payout received in the wallet." />
      </div>
    </div>
  );
}
