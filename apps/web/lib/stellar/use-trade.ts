"use client";

import { useState } from "react";

import type { Market, Order, Quote } from "@fair-guess/kit/market";
import { costLimit } from "@fair-guess/kit/trade";
import { toNumber, toUnits } from "@fair-guess/kit/units";

import { CONTRACT_ID } from "@/lib/stellar/config";
import { useOwnBalances } from "@/lib/stellar/own-account";
import type { SendOutcome } from "@/lib/stellar/send-from-wallet";
import { type Sending, useSend } from "@/lib/stellar/use-send";

const VALID_SECONDS = 180;

type PlacedTrade = {
  market: Market;
  orders: readonly Order[];
  /** The price that the contract quoted. */
  price: Quote;
  doneText: string;
};

export type Trading = Omit<Sending, "run"> & {
  /** Says what the last trade did, also after the ticket has changed. */
  doneText: string;
  /** Resolves to `null` when another trade is still on its way. */
  place: (trade: PlacedTrade) => Promise<SendOutcome | null>;
};

/** The trades of a page. It belongs above the ticket, which disappears when trading ends, so that the
    visitor still sees how the last trade ended. */
export function useTrade(): Trading {
  const { value: balances } = useOwnBalances();
  const { run, ...sending } = useSend();
  const [doneText, setDoneText] = useState("");

  function place({ market, orders, price, doneText: text }: PlacedTrade): Promise<SendOutcome | null> {
    setDoneText(text);
    const now = Math.floor(Date.now() / 1000);
    const limit = toUnits(costLimit(market, orders, toNumber(price.cost), now));
    /** The contract collects the whole limit before it returns the rest, so the wallet must hold it. */
    const held = balances ? (balances.usdc ?? 0n) : limit;
    const payable = held > price.cost ? held : price.cost;
    return run(({ trade }, trader) => [
      trade(CONTRACT_ID, {
        marketId: market.id,
        trader,
        orders,
        maxCost: limit < payable ? limit : payable,
        expiresAt: now + VALID_SECONDS,
      }),
    ]);
  }

  return { ...sending, doneText, place };
}
