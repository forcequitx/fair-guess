import { LISTED_PER_CREATOR, type Market } from "@fair-guess/kit/market";
import { timeframeOf } from "@fair-guess/kit/timeframe";

import { KEEPER_ADDRESS } from "@/lib/stellar/config";

/** Whether Fair Guess itself opened the market. Anyone can open price markets, but only the resolver can
    open event markets. */
export function isOurs({ creator, source }: Market): boolean {
  return creator === KEEPER_ADDRESS || source.kind === "event";
}

/** Leaves out the older markets of a creator with very many. The list of the server has the same limit, and
    the live connection brings the markets of everyone. */
export function limitOthers(markets: readonly Market[]): Market[] {
  const counts = new Map<string, number>();
  return markets
    .toSorted((a, b) => b.id - a.id)
    .filter((market) => {
      if (isOurs(market)) return true;
      const count = (counts.get(market.creator) ?? 0) + 1;
      counts.set(market.creator, count);
      return count <= LISTED_PER_CREATOR;
    });
}

/** The markets of Fair Guess before others, the next to close on top. */
export function inListOrder(markets: readonly Market[]): Market[] {
  return markets.toSorted(
    (a, b) => Number(isOurs(b)) - Number(isOurs(a)) || a.closes_at - b.closes_at || a.id - b.id,
  );
}

/** The open market on the same price and timeframe that comes after this one. */
export function nextMarket(before: Market, markets: readonly Market[], now: number): Market | undefined {
  const { source } = before;
  if (source.kind !== "price") return undefined;
  return inListOrder(markets).find(
    (market) =>
      market.source.kind === "price" &&
      market.source.asset === source.asset &&
      timeframeOf(market) === timeframeOf(before) &&
      market.closes_at > before.closes_at &&
      isOurs(market) &&
      market.trading_ends_at > now,
  );
}
