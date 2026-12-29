"use client";

import type { Market, Order } from "@fair-guess/kit/market";

import { SendButton } from "@/components/trade/SendButton";
import { Notice } from "@/components/ui/Notice";
import { refusalText } from "@/lib/stellar/send-text";
import type { useQuote } from "@/lib/stellar/use-quote";
import type { Trading } from "@/lib/stellar/use-trade";

type Props = {
  market: Market;
  trading: Trading;
  /** `null` while there is no trade to make. */
  orders: readonly Order[] | null;
  quote: ReturnType<typeof useQuote>;
  label: string;
  doneText: string;
  onDone?: (hash: string) => void;
};

export function TradeButton({ market, trading, orders, quote, label, doneText, onDone }: Props) {
  const price = orders && quote?.ok ? quote.value : null;

  async function place(): Promise<void> {
    if (!orders || !price) return;
    const outcome = await trading.place({ market, orders, price, doneText });
    if (outcome?.kind === "done") onDone?.(outcome.hash);
  }

  return (
    <SendButton
      label={label}
      purpose="order"
      cost={price?.cost ?? null}
      sending={trading}
      doneText={trading.doneText}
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
