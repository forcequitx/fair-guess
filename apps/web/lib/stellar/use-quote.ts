"use client";

import { useEffect, useState } from "react";

import type { ContractError } from "@fair-guess/kit/contract-error";
import type { Order, Quote } from "@fair-guess/kit/market";
import type { ListedMarket } from "@fair-guess/kit/market-json";
import type { Result } from "@fair-guess/kit/result";

type Answer = Result<Quote, ContractError | "Unreachable">;

const PAUSE_MS = 300;
/** Prices also move with time alone, so a quote is asked for again after so many seconds. */
const VALID_SECONDS = 15;

async function ask(marketId: number, trader: string | null, orders: readonly Order[]): Promise<Answer> {
  try {
    const [{ chain }, { readQuote }] = await Promise.all([
      import("@/lib/stellar/chain"),
      import("@fair-guess/kit/read"),
    ]);
    return await readQuote(chain, marketId, trader, orders);
  } catch {
    return { ok: false, error: "Unreachable" };
  }
}

/** The contract's own price for a trade, read once the visitor pauses. It is read again when the market
    changes, and the last answer stays until then. `null` means it is not known yet. */
export function useQuote(request: {
  market: ListedMarket;
  trader: string | null;
  orders: readonly Order[] | null;
  now: number;
}): Answer | null {
  const { market, trader, now } = request;
  const { id: marketId, change } = market;
  const period = Math.floor(now / VALID_SECONDS);
  const [answer, setAnswer] = useState<{ key: string; answer: Answer } | null>(null);
  /** Every render makes a new list, so the effect depends on what is in it. */
  const orders = request.orders && JSON.stringify(request.orders);
  const key = [marketId, trader, orders].join("|");

  useEffect(() => {
    if (orders === null) return;
    let isCurrent = true;
    const wanted = JSON.parse(orders) as Order[];
    const timer = setTimeout(() => {
      void ask(marketId, trader, wanted).then((next) => isCurrent && setAnswer({ key, answer: next }));
    }, PAUSE_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [key, marketId, trader, orders, change, period]);

  return orders !== null && answer?.key === key ? answer.answer : null;
}
