"use client";

import { toNumber } from "@fair-guess/kit/units";

import { poolWorthOf } from "@/lib/created-market";
import { worthOf } from "@/lib/position";
import { useOwnBalances, useOwnMarkets, useOwnTrades } from "@/lib/stellar/own-account";
import { useMarketTime } from "@/lib/use-known-markets";

/** In dollars. */
export type OwnAmount = number | "loading" | "unavailable";

export type OwnWorth = {
  cash: OwnAmount;
  /** In positions. */
  invested: OwnAmount;
  /** In the pools of the markets that the wallet created. */
  pooled: OwnAmount;
  total: OwnAmount;
};

/** What the connected wallet is worth. */
export function useOwnWorth(): OwnWorth {
  const now = useMarketTime();
  const balances = useOwnBalances();
  const own = useOwnTrades();
  const created = useOwnMarkets();
  const cash = amountOf(balances.value, balances.hasFailed, ({ usdc }) => toNumber(usdc ?? 0n));
  const invested = amountOf(own.value, own.hasFailed, ({ positions }) =>
    positions.reduce((sum, each) => sum + worthOf(each, now), 0),
  );
  const pooled = amountOf(created.value, created.hasFailed, (markets) =>
    markets.reduce((sum, each) => sum + poolWorthOf(each), 0),
  );
  return { cash, invested, pooled, total: sumOf([cash, invested, pooled]) };
}

/** An amount that is counted from something the page reads. A value that was read once stays in use when a
    later read fails. */
export function amountOf<Value>(
  value: Value | undefined,
  hasFailed: boolean,
  count: (value: Value) => number,
): OwnAmount {
  if (value !== undefined) return count(value);
  return hasFailed ? "unavailable" : "loading";
}

/** A sum needs all of its parts. */
export function sumOf(parts: readonly OwnAmount[]): OwnAmount {
  if (parts.includes("unavailable")) return "unavailable";
  let sum = 0;
  for (const part of parts) {
    if (typeof part !== "number") return "loading";
    sum += part;
  }
  return sum;
}
