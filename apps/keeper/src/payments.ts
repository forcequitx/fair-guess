import type { Market } from "@fair-guess/kit/market";
import { claim, withdrawPool } from "@fair-guess/kit/operation";
import { readPositions, readTraders } from "@fair-guess/kit/read";
import type { Wallet } from "@fair-guess/service-kit/wallet";

import { chain, perform } from "./accounts.ts";
import type { IsResting, Next } from "./lane.ts";

/** Who is still to be paid in a market. Nobody can join once it has ended, so the list is read once. */
const unpaid = new Map<number, string[]>();

/** The next position to pay, or a pool to collect once all are paid. The market with the fewest open
    positions goes first, so that one with thousands of them does not hold up the others. `wallet` pays only
    the network fees. */
export async function nextPayment(
  wallet: Wallet,
  markets: readonly Market[],
  isResting: IsResting,
): Promise<Next | null> {
  const ended = markets
    .filter((market) => market.status !== "open")
    .toSorted((a, b) => a.unpaid_positions - b.unpaid_positions);
  for (const market of ended) {
    if (market.unpaid_positions === 0) {
      const item = `pool ${market.id}`;
      unpaid.delete(market.id);
      if (isResting(item)) continue;
      const text = `collected the pool of market ${market.id}`;
      const run = () => perform(wallet, text, withdrawPool(chain.contractId, market.id));
      return { kind: "job", items: [item], run };
    }
    const item = `list ${market.id}`;
    const traders = unpaid.get(market.id) ?? [];
    if (traders.length > 0)
      return { kind: "job", items: [], run: () => payFirst(wallet, market.id, traders) };
    /** An empty list with open positions means that a payment failed. */
    if (isResting(item)) continue;
    const run = async () => unpaid.set(market.id, await readUnpaid(market));
    return { kind: "job", items: [item], run };
  }
  return null;
}

async function payFirst(wallet: Wallet, marketId: number, traders: string[]): Promise<void> {
  const trader = traders.shift();
  if (!trader) return;
  await perform(wallet, `paid a position in market ${marketId}`, claim(chain.contractId, marketId, trader));
}

async function readUnpaid(market: Market): Promise<string[]> {
  const unpaidTraders: string[] = [];
  for (let start = 0; start < market.traders;) {
    const traders = await readTraders(chain, market.id, start);
    if (traders.length === 0) break;
    const keys = traders.map((trader) => ({ marketId: market.id, trader }));
    const positions = await readPositions(chain, keys);
    unpaidTraders.push(...traders.filter((_, i) => positions[i]?.status === "open"));
    start += traders.length;
  }
  return unpaidTraders;
}
