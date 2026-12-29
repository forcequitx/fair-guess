"use client";

import { createContext, useContext } from "react";

import type { Balances } from "@fair-guess/kit/balances";
import type { Position } from "@fair-guess/kit/market";

import type { CreatedMarket, HistoryEvent, OwnPosition } from "@/lib/api";
import { useAddress } from "@/lib/stellar/wallet";

export type Shared<Value> = {
  /** `undefined` while it loads, and without a wallet. */
  value: Value | undefined;
  hasFailed: boolean;
  readAgain: () => void;
};

export type OwnTrades = {
  /** Newest market first. */
  positions: OwnPosition[];
  /** The trades and payouts of the trader, newest first. */
  events: HistoryEvent[];
};

const NOTHING = { value: undefined, hasFailed: false, readAgain: () => {} };

/** One read of each serves the header, the ticket, the wallet and the portfolio page. */
export const OwnTradesContext = createContext<Shared<OwnTrades>>(NOTHING);
export const OwnBalancesContext = createContext<Shared<Balances>>(NOTHING);
export const OwnMarketsContext = createContext<Shared<CreatedMarket[]>>(NOTHING);

/** Everything the connected wallet has or had. */
export function useOwnTrades(): Shared<OwnTrades> {
  return useContext(OwnTradesContext);
}

export type OwnPositionRead = {
  /** `null` when the wallet has none, and also as long as `isKnown` is false. */
  position: Position | null;
  isKnown: boolean;
  hasFailed: boolean;
  readAgain: () => void;
};

/** What the connected wallet has in one market. Without a wallet, it is known that there is nothing. */
export function useOwnPosition(marketId: number): OwnPositionRead {
  const address = useAddress();
  const { value, hasFailed, readAgain } = useOwnTrades();
  const position = value?.positions.find(({ market }) => market.id === marketId)?.position ?? null;
  return { position, isKnown: address === null || value !== undefined, hasFailed, readAgain };
}

/** The markets that the connected wallet created, the newest first. */
export function useOwnMarkets(): Shared<CreatedMarket[]> {
  return useContext(OwnMarketsContext);
}

/** The test money in the connected wallet. */
export function useOwnBalances(): Shared<Balances> {
  return useContext(OwnBalancesContext);
}
