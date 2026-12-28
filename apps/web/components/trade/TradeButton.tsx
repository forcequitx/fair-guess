"use client";

import { useState } from "react";

import type { Market, Order } from "@fair-guess/kit/market";
import { costLimit } from "@fair-guess/kit/trade";
import { toNumber, toUnits } from "@fair-guess/kit/units";

import { SendButton } from "@/components/trade/SendButton";
import { Notice } from "@/components/ui/Notice";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { refusalText } from "@/lib/stellar/send-text";
import type { useQuote } from "@/lib/stellar/use-quote";
import { useSend } from "@/lib/stellar/use-send";

type Props = {
  market: Market;
  /** `null` while there is no trade to make. */
  orders: readonly Order[] | null;
  quote: ReturnType<typeof useQuote>;
  label: string;
  doneText: string;
  onDone?: (hash: string) => void;
};

const VALID_SECONDS = 180;

/** Places a trade at the price that the contract quoted. */
export function TradeButton({ market, orders, quote, label, doneText, onDone }: Props) {
  const { value: balances } = useOwnBalances();
  const { state, run } = useSend();
  /** Says what the last trade did, also after the ticket has changed. */
  const [placedText, setPlacedText] = useState(doneText);

  const price = orders && quote?.ok ? quote.value : null;

  async function place(): Promise<void> {
    if (!orders || !price) return;
    setPlacedText(doneText);
    const held = balances?.usdc ?? 0n;
    const limit = toUnits(costLimit(toNumber(price.cost)));
    /** The contract collects the whole limit before it returns the rest, so the wallet must hold it. */
    const payable = held > price.cost ? held : price.cost;
    const outcome = await run(({ trade }, trader) => [
      trade(CONTRACT_ID, {
        marketId: market.id,
        trader,
        orders,
        maxCost: limit < payable ? limit : payable,
        expiresAt: Math.floor(Date.now() / 1000) + VALID_SECONDS,
      }),
    ]);
    if (outcome?.kind === "done") onDone?.(outcome.hash);
  }

  return (
    <SendButton
      label={label}
      purpose="order"
      cost={price?.cost ?? null}
      state={state}
      doneText={placedText}
      onSend={place}
    >
      {orders && quote && !quote.ok && (
        <Notice tone="bad" isLive>
          <p>
            {quote.error === "Unreachable"
              ? "The quote could not be loaded. Retrying automatically."
              : refusalText(quote.error)}
          </p>
        </Notice>
      )}
    </SendButton>
  );
}
