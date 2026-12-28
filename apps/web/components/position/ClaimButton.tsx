"use client";

import { HandCoinsIcon } from "@phosphor-icons/react/ssr";

import { SendNotice } from "@/components/trade/SendNotice";
import { Button } from "@/components/ui/Button";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { SHORT_STAGE_TEXT } from "@/lib/stellar/send-text";
import { useSend } from "@/lib/stellar/use-send";

import styles from "./ClaimButton.module.css";

type Props = {
  marketId: number;
  /** Hides the button and keeps the message of the payment that was just made. */
  isPaid?: boolean;
};

/** Collects what a finished market owes the connected trader. Its message takes the whole width below. */
export function ClaimButton({ marketId, isPaid = false }: Props) {
  const { state, run } = useSend();
  const isBusy = state.kind === "working";
  return (
    <div className={styles.inRow}>
      <div className={styles.button}>
        {!isPaid && (
          <Button
            isWide
            icon={<HandCoinsIcon size={16} aria-hidden />}
            isBusy={isBusy}
            onClick={() => void run(({ claim }, trader) => [claim(CONTRACT_ID, marketId, trader)])}
          >
            {isBusy ? SHORT_STAGE_TEXT[state.stage] : "Collect"}
          </Button>
        )}
      </div>
      <div className={styles.notice}>
        <SendNotice state={state} doneText="Payout received in the wallet." />
      </div>
    </div>
  );
}
