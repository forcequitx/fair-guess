"use client";

import { toUnits } from "@fair-guess/kit/units";

import { SendButton } from "@/components/trade/SendButton";
import { createdMarketId, type NewMarket, type ReadyMarket, termsOf } from "@/lib/create-form";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { useSend } from "@/lib/stellar/use-send";

type Props = {
  /** `null` while the form has a problem. */
  market: ReadyMarket | null;
  /** The market goes to the wallet now, so it must stay as it is until `onEnd`. */
  onStart: (market: ReadyMarket) => void;
  /** `null` when the market was not created. */
  onEnd: (created: NewMarket | null) => void;
};

/** Creates the market on the screen, and pays its pool from the connected wallet. */
export function CreateButton({ market, onStart, onEnd }: Props) {
  const sending = useSend();

  async function create(): Promise<void> {
    if (!market) return;
    onStart(market);
    const outcome = await sending.run(({ createPriceMarkets }, creator) => [
      createPriceMarkets(CONTRACT_ID, creator, [termsOf(market)]),
    ]);
    if (!outcome) return;
    onEnd(outcome.kind === "done" ? { id: createdMarketId(outcome.value), hash: outcome.hash } : null);
  }

  return (
    <SendButton
      label="Create market"
      purpose="pool"
      cost={market && toUnits(market.pool)}
      sending={sending}
      doneText="The market is created."
      onSend={create}
    />
  );
}
