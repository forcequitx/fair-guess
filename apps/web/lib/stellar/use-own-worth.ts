"use client";

import { toNumber } from "@fair-guess/kit/units";

import { poolWorthOf } from "@/lib/created-market";
import { worthOf } from "@/lib/position";
import { useOwnBalances, useOwnMarkets, useOwnTrades } from "@/lib/stellar/own-account";
import { useMarketTime } from "@/lib/use-known-markets";

/** In dollars. Each is `null` while it loads. */
export type OwnWorth = {
  cash: number | null;
  /** In positions. */
  invested: number | null;
  /** In the pools of the markets that the wallet created. */
  pooled: number | null;
  total: number | null;
};

/** What the connected wallet is worth. */
export function useOwnWorth(): OwnWorth {
  const now = useMarketTime();
  const { value: balances } = useOwnBalances();
  const { value: own } = useOwnTrades();
  const { value: created } = useOwnMarkets();
  const cash = balances ? toNumber(balances.usdc ?? 0n) : null;
  const invested = own ? own.positions.reduce((sum, each) => sum + worthOf(each, now), 0) : null;
  const pooled = created ? created.reduce((sum, each) => sum + poolWorthOf(each), 0) : null;
  const isLoading = cash === null || invested === null || pooled === null;
  return { cash, invested, pooled, total: isLoading ? null : cash + invested + pooled };
}
