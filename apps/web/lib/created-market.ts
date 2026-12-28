import { toNumber } from "@fair-guess/kit/units";

import type { CreatedMarket } from "@/lib/api";

/** Whether nothing of the pool is owed to traders any more. */
export function isPoolDue({ market }: CreatedMarket): boolean {
  return market.status !== "open" && market.unpaid_positions === 0;
}

/** What came back from the pool, or waits for its creator. `null` while the traders are not paid yet, and
    when the indexer missed how much came back. */
export function poolReturnOf(created: CreatedMarket): bigint | null {
  const { market, pool_return: poolReturn } = created;
  if (poolReturn) return poolReturn.amount;
  return isPoolDue(created) && market.vault > 0n ? market.vault : null;
}

/** What is still in the market for its creator, in dollars. Until the traders are paid nobody knows what
    will be left, so a pool counts as much as was put in. */
export function poolWorthOf(created: CreatedMarket): number {
  const { market, pool_return: poolReturn } = created;
  if (poolReturn) return 0;
  return toNumber(isPoolDue(created) ? market.vault : market.backing);
}

/** What the creator gained or lost with a pool, in dollars. `null` while that is not known. */
export function poolProfitOf(created: CreatedMarket): number | null {
  const amount = poolReturnOf(created);
  return amount === null ? null : toNumber(amount - created.market.backing);
}
