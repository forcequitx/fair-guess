"use client";

import { type ReactNode, useCallback } from "react";

import { readBalances } from "@fair-guess/kit/balances";

import { readTraderEvents, readTraderPositions } from "@/lib/api";
import { knownMarkets, learn } from "@/lib/known-markets";
import {
  OwnBalancesContext,
  OwnMarketsContext,
  type OwnTrades,
  OwnTradesContext,
} from "@/lib/stellar/own-account";
import { useCreatedMarkets } from "@/lib/stellar/use-created-markets";
import { useAddress } from "@/lib/stellar/wallet";
import { useLatestRead } from "@/lib/use-latest-read";
import { useStore } from "@/lib/use-store";

/** The live connection announces every change of an own position, so this pace is only for one that was
    missed, and for money that arrives from elsewhere. */
const EVERY_MS = 60_000;
const MOST_EVENTS = 1_000;

async function readTrades(address: string): Promise<OwnTrades> {
  const [{ positions, change }, events] = await Promise.all([
    readTraderPositions(address),
    readTraderEvents(address, MOST_EVENTS),
  ]);
  learn({ markets: positions.map(({ market }) => market), rates: [], change });
  return { positions, events };
}

/** Reads what the connected wallet has, once for every part of the app. */
export function OwnAccountProvider({ children }: { children: ReactNode }) {
  const address = useAddress();
  const known = useStore(knownMarkets);
  const readMoney = useCallback(() => readBalances(address ?? ""), [address]);
  const readOwn = useCallback(() => readTrades(address ?? ""), [address]);
  const balances = useLatestRead(address ? readMoney : null, EVERY_MS);
  const trades = useLatestRead(address ? readOwn : null, EVERY_MS);
  const markets = useCreatedMarkets(address);
  /** A market can change without a trade of this wallet, for example when it gets its result. */
  const value = trades.value && {
    ...trades.value,
    positions: trades.value.positions.map(({ market, position }) => ({
      market: known.markets.get(market.id) ?? market,
      position,
    })),
  };
  return (
    <OwnBalancesContext value={balances}>
      <OwnTradesContext value={{ ...trades, value }}>
        <OwnMarketsContext value={markets}>{children}</OwnMarketsContext>
      </OwnTradesContext>
    </OwnBalancesContext>
  );
}
