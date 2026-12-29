"use client";

import type { Market } from "@fair-guess/kit/market";

import { formatTime, formatTimeLeft } from "@/lib/format";
import { useMarketTime } from "@/lib/use-known-markets";

/** Counts down to the end of trading, and then to the close. */
export function ClosingTime({ market }: { market: Market }) {
  const now = useMarketTime();
  const { status, trading_ends_at: tradingEnds, closes_at: closes } = market;
  if (status !== "open") return formatTime(closes);
  if (now < tradingEnds) return `${formatTimeLeft(tradingEnds - now)} to trade`;
  if (now < closes) return `Result in ${formatTimeLeft(closes - now)}`;
  return "Awaiting result";
}
