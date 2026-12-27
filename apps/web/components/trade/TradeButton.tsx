"use client";

import { useState } from "react";

import type { Market, Order } from "@fair-guess/kit/market";
import { costLimit } from "@fair-guess/kit/trade";
import { toNumber, toUnits } from "@fair-guess/kit/units";

import { SendNotice } from "@/components/trade/SendNotice";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { formatWholeMoney } from "@/lib/format";
import { CONTRACT_ID } from "@/lib/stellar/config";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { refusalText, SEND_STAGE_TEXT } from "@/lib/stellar/send-text";
import type { useQuote } from "@/lib/stellar/use-quote";
import { useSend } from "@/lib/stellar/use-send";
import { useWallet } from "@/lib/stellar/wallet";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./TradeButton.module.css";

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

/** Places a trade, or leads to the wallet or the test money that is still missing. */
export function TradeButton({ market, orders, quote, label, doneText, onDone }: Props) {
  const wallet = useWallet();
  const address = wallet.status === "connected" ? wallet.address : null;
  const { value: balances } = useOwnBalances();
  const { state, run } = useSend();
  /** Says what the last trade did, also after the ticket has changed. */
  const [placedText, setPlacedText] = useState(doneText);

  const price = quote?.ok ? quote.value : null;
  const held = balances?.usdc ?? 0n;
  const missing = balances && price ? toNumber(price.cost - held) : 0;

  async function place(): Promise<void> {
    if (!orders || !price) return;
    setPlacedText(doneText);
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

  function renderButton() {
    if (wallet.status === "reconnecting") {
      return (
        <Button isWide isLarge isBusy>
          Reconnecting the wallet…
        </Button>
      );
    }
    if (!address) {
      return (
        <Button isWide isLarge onClick={openWalletDialog}>
          Connect a wallet
        </Button>
      );
    }
    if (missing > 0 && state.kind !== "working") {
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
        disabled={!orders || !price}
        onClick={() => void place()}
      >
        {state.kind === "working" ? SEND_STAGE_TEXT[state.stage] : label}
      </Button>
    );
  }

  return (
    <div className={styles.action}>
      {orders && quote && !quote.ok && (
        <Notice tone="bad" isLive>
          <p>
            {quote.error === "Unreachable"
              ? "The quote could not be loaded. Retrying automatically."
              : refusalText(quote.error)}
          </p>
        </Notice>
      )}
      {address && missing > 0 && (
        <Notice tone="warning" isLive>
          <p>This order needs about {formatWholeMoney(Math.ceil(missing))} more test USDC.</p>
        </Notice>
      )}
      {renderButton()}
      <SendNotice state={state} doneText={placedText} />
    </div>
  );
}
