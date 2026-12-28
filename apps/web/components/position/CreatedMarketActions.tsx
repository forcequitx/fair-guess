"use client";

import { HandCoinsIcon, UsersIcon } from "@phosphor-icons/react/ssr";

import { type Market, stageOf } from "@fair-guess/kit/market";

import { SendNotice } from "@/components/trade/SendNotice";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Notice } from "@/components/ui/Notice";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { SHORT_STAGE_TEXT } from "@/lib/stellar/send-text";
import { usePayNext } from "@/lib/stellar/use-pay-next";
import { useSend } from "@/lib/stellar/use-send";

import styles from "./ClaimButton.module.css";

type Props = {
  market: Market;
  /** Hides the buttons and keeps the message of what was just done. */
  isReturned: boolean;
  /** Unix seconds. */
  now: number;
};

/** The next step towards the creator's money, for when no keeper takes it. */
export function CreatedMarketActions({ market, isReturned, now }: Props) {
  const { state: payState, payNext } = usePayNext(market);
  const { state: collectState, run: collect } = useSend();
  const { id, source, status, vault, unpaid_positions: unpaid } = market;
  const isFinished = status !== "open" && !isReturned;
  const canSettle = source.kind === "price" && stageOf(market, now) === "waiting" && !isReturned;
  const canPay = isFinished && unpaid > 0;
  /** The record of the market follows a few seconds after the transaction. */
  const canCollect = isFinished && unpaid === 0 && vault > 0n && collectState.kind !== "done";

  function renderNotice() {
    if (collectState.kind !== "idle")
      return <SendNotice state={collectState} doneText="Pool received in the wallet." />;
    if (payState.kind !== "all-paid")
      return <SendNotice state={payState} doneText="One position is settled." />;
    return (
      <Notice isLive>
        <p>Every position of this market is already paid.</p>
      </Notice>
    );
  }

  return (
    <div className={styles.inRow}>
      <div className={styles.button}>
        {canSettle && (
          <ButtonLink href={`/markets/${id}`} isWide>
            Settle
          </ButtonLink>
        )}
        {canPay && (
          <Button
            isWide
            icon={<UsersIcon size={16} aria-hidden />}
            isBusy={payState.kind === "working"}
            onClick={() => void payNext()}
          >
            {payState.kind === "working" ? SHORT_STAGE_TEXT[payState.stage] : "Pay traders"}
          </Button>
        )}
        {canCollect && (
          <Button
            isWide
            icon={<HandCoinsIcon size={16} aria-hidden />}
            isBusy={collectState.kind === "working"}
            onClick={() => void collect(({ withdrawPool }) => [withdrawPool(CONTRACT_ID, id)])}
          >
            {collectState.kind === "working" ? SHORT_STAGE_TEXT[collectState.stage] : "Collect"}
          </Button>
        )}
      </div>
      <div className={styles.notice}>{renderNotice()}</div>
    </div>
  );
}
