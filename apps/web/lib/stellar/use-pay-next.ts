"use client";

import { useRef, useState } from "react";

import type { Market } from "@fair-guess/kit/market";

import { CONTRACT_ID } from "@/lib/stellar/config";
import { type SendState, useSend } from "@/lib/stellar/use-send";
import { currentAddress } from "@/lib/stellar/wallet";

/** `all-paid` means that the contract has no unpaid position left, for example because the keeper was faster. */
export type PayState = SendState | { kind: "all-paid" };

const SEARCHING: PayState = { kind: "working", stage: "preparing" };
const UNREACHABLE: PayState = { kind: "problem", problem: { kind: "unreachable" } };
const ALL_PAID: PayState = { kind: "all-paid" };

/** The first trader who is still to be paid, or `null`. A `waiting` position no longer holds up the pool, so
    only an `open` one counts. */
async function findUnpaid(market: Market, paid: ReadonlySet<string>): Promise<string | null> {
  const [{ chain }, { readPositions, readTraders }] = await Promise.all([
    import("@/lib/stellar/chain"),
    import("@fair-guess/kit/read"),
  ]);
  for (let start = 0; start < market.traders;) {
    const traders = await readTraders(chain, market.id, start);
    if (traders.length === 0) return null;
    const keys = traders.map((trader) => ({ marketId: market.id, trader }));
    const positions = await readPositions(chain, keys);
    const unpaid = traders.find((trader, i) => positions[i]?.status === "open" && !paid.has(trader));
    if (unpaid) return unpaid;
    start += traders.length;
  }
  return null;
}

/** Pays one trader of a finished market with each call, because `claim` takes one position. */
export function usePayNext(market: Market): { state: PayState; payNext: () => Promise<void> } {
  const { state, run } = useSend();
  /** Set during the search for a trader, and after one that found nobody. */
  const [search, setSearch] = useState<PayState | null>(null);
  const isBusy = useRef(false);
  /** Several computers answer for one RPC address, and one that is behind still shows these as open. */
  const paid = useRef(new Set<string>());

  async function payNext(): Promise<void> {
    if (isBusy.current) return;
    isBusy.current = true;
    const address = currentAddress();
    setSearch(SEARCHING);
    const trader = await findUnpaid(market, paid.current).catch(() => undefined);
    setSearch(trader === undefined ? UNREACHABLE : trader === null ? ALL_PAID : null);
    /** Another wallet may be connected by now, and it was not asked to pay. */
    if (trader && currentAddress() === address) {
      const outcome = await run(({ claim }) => [claim(CONTRACT_ID, market.id, trader)]);
      if (outcome?.kind === "done") paid.current.add(trader);
    }
    isBusy.current = false;
  }

  return { state: search ?? state, payNext };
}
