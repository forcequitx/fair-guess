"use client";

import { useRef, useState } from "react";

import { type Market, PAID_TOGETHER } from "@fair-guess/kit/market";

import { CONTRACT_ID } from "@/lib/stellar/config";
import { type SendState, useSend } from "@/lib/stellar/use-send";
import { currentAddress } from "@/lib/stellar/wallet";

/** `all-paid` means that the contract has no unpaid position left, for example because the keeper was faster. */
export type PayState = SendState | { kind: "all-paid" };

const SEARCHING: PayState = { kind: "working", stage: "preparing" };
const UNREACHABLE: PayState = { kind: "problem", problem: { kind: "unreachable" } };
const ALL_PAID: PayState = { kind: "all-paid" };

/** The next traders who are still to be paid, as many as one transaction holds. A `waiting` position no longer
    holds up the pool, so only an `open` one counts. */
async function findUnpaid(market: Market, paid: ReadonlySet<string>): Promise<string[]> {
  const [{ chain }, { readPositions, readTraders }] = await Promise.all([
    import("@/lib/stellar/chain"),
    import("@fair-guess/kit/read"),
  ]);
  for (let start = 0; start < market.traders;) {
    const traders = await readTraders(chain, market.id, start);
    if (traders.length === 0) return [];
    const keys = traders.map((trader) => ({ marketId: market.id, trader }));
    const positions = await readPositions(chain, keys);
    const unpaid = traders.filter((trader, i) => positions[i]?.status === "open" && !paid.has(trader));
    if (unpaid.length > 0) return unpaid.slice(0, PAID_TOGETHER);
    start += traders.length;
  }
  return [];
}

/** Pays traders of a finished market with each call. */
export function usePayNext(market: Market): { state: PayState; payNext: () => Promise<void> } {
  const { state, run } = useSend();
  /** Set during the search for traders, and after one that found nobody. */
  const [search, setSearch] = useState<PayState | null>(null);
  const isBusy = useRef(false);
  /** Several computers answer for one RPC address, and one that is behind still shows these as open. */
  const paid = useRef(new Set<string>());

  async function payNext(): Promise<void> {
    if (isBusy.current) return;
    isBusy.current = true;
    const address = currentAddress();
    setSearch(SEARCHING);
    const traders = await findUnpaid(market, paid.current).catch(() => null);
    setSearch(traders === null ? UNREACHABLE : traders.length === 0 ? ALL_PAID : null);
    /** Another wallet may be connected by now, and it was not asked to pay. */
    if (traders && traders.length > 0 && currentAddress() === address) {
      const outcome = await run(({ claimMany }) => [claimMany(CONTRACT_ID, market.id, traders)]);
      if (outcome?.kind === "done") for (const trader of traders) paid.current.add(trader);
    }
    isBusy.current = false;
  }

  return { state: search ?? state, payNext };
}
