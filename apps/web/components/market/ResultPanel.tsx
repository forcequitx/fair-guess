"use client";

import { CheckCircleIcon } from "@phosphor-icons/react/ssr";

import { type Market, stageOf } from "@fair-guess/kit/market";

import { NextMarketLink } from "@/components/market/NextMarketLink";
import { SendNotice } from "@/components/trade/SendNotice";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { formatTime } from "@/lib/format";
import { formatRate, spanLabel, unitOf } from "@/lib/market-text";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { SEND_STAGE_TEXT } from "@/lib/stellar/send-text";
import { useSend } from "@/lib/stellar/use-send";
import { useAddress } from "@/lib/stellar/wallet";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./ResultPanel.module.css";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
/** When anyone may refund a market that still has no result. */
const REFUND_AFTER = { price: HOUR, event: 7 * DAY };

/** What happened after trading closed, and what anyone can do if the keeper does not finish the market. */
export function ResultPanel({ market, now }: { market: Market; now: number }) {
  const address = useAddress();
  const settling = useSend();
  const refunding = useSend();
  const { id, source, closes_at: closes } = market;
  const stage = stageOf(market, now);
  const isFrozen =
    settling.state.kind === "problem" &&
    settling.state.problem.kind === "refused" &&
    settling.state.problem.reason === "PriceFrozen";
  const canSettle = stage === "waiting" && source.kind === "price";
  const canRefund = stage === "waiting" && (isFrozen || now >= closes + REFUND_AFTER[source.kind]);

  if (stage === "settled") {
    const { result, chances, closing_rate: closingRate } = market;
    return (
      <Panel>
        <div className={styles.result}>
          <CheckCircleIcon size={44} weight="fill" aria-hidden />
          <h2>{spanLabel(source, chances.length, { first: result, last: result })}</h2>
          <p>
            {source.kind === "event"
              ? `The result on Polymarket, in ${unitOf(source)}`
              : `The market closed at ${formatRate(source, closingRate)} ${unitOf(source)}`}
          </p>
        </div>
        <NextMarketLink market={market} />
      </Panel>
    );
  }
  return (
    <Panel title={stage === "refunded" ? "Market refunded" : "Trading is closed"}>
      <p>{describe(market, now)}</p>
      <NextMarketLink market={market} />
      {(canSettle || canRefund) && !address && (
        <Button isWide onClick={openWalletDialog}>
          Connect a wallet
        </Button>
      )}
      {canSettle && address && (
        <>
          <Button
            isWide
            isBusy={settling.state.kind === "working"}
            onClick={() => void settling.run(({ settle }) => [settle(CONTRACT_ID, id)])}
          >
            {settling.state.kind === "working" ? SEND_STAGE_TEXT[settling.state.stage] : "Settle market"}
          </Button>
          <SendNotice state={settling.state} doneText="Market settled." />
        </>
      )}
      {canRefund && address && (
        <>
          <Button
            variant="secondary"
            isWide
            isBusy={refunding.state.kind === "working"}
            onClick={() => void refunding.run(({ refund }) => [refund(CONTRACT_ID, id)])}
          >
            {refunding.state.kind === "working" ? SEND_STAGE_TEXT[refunding.state.stage] : "Refund market"}
          </Button>
          <SendNotice state={refunding.state} doneText="Market refunded." />
        </>
      )}
    </Panel>
  );
}

function describe(market: Market, now: number): string {
  const isPrice = market.source.kind === "price";
  const stage = stageOf(market, now);
  if (stage === "refunded") {
    return isPrice
      ? "No valid price was available at the close. Everyone gets back what they paid, fees included."
      : "No clear result was published. Everyone gets back what they paid, fees included.";
  }
  if (stage !== "waiting") return `The result is due at ${formatTime(market.closes_at)}.`;
  return isPrice
    ? "The market has closed. Settlement usually takes less than a minute and can also be started here."
    : "The market has closed. The result follows once Polymarket has published it.";
}
