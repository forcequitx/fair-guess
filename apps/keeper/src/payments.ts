import { type Market, PAID_TOGETHER } from "@fair-guess/kit/market";
import { claimMany, withdrawPool } from "@fair-guess/kit/operation";
import { readPositions, readTraders } from "@fair-guess/kit/read";
import type { Wallet } from "@fair-guess/service-kit/wallet";

import { chain, perform } from "./accounts.ts";
import type { IsResting, Next } from "./lane.ts";

/** The USDC contract refuses a creator who no longer accepts USDC. Such a pool waits this long, because many
    of them would otherwise keep the lane from paying everyone else. */
const REFUSED_POOL_WAIT_MS = 60 * 60_000;
/** Until when each refused pool is left alone, by the number of its market. */
const refusedPools = new Map<number, number>();

/** How far the traders of a market have been read, and which of those read are still to be paid. Reading
    one page at a time keeps a single step short even when a market has tens of thousands of traders. */
type Scan = { start: number; unpaid: string[] };
const scans = new Map<number, Scan>();

/** The next positions to pay, or a pool to collect once all are paid. The market with the fewest open
    positions goes first, so that one with thousands of them does not hold up the others. `wallet` pays only
    the network fees. */
export function nextPayment(wallet: Wallet, markets: readonly Market[], isResting: IsResting): Next | null {
  const now = Date.now();
  for (const [id, end] of refusedPools) if (end <= now) refusedPools.delete(id);
  const ended = markets
    .filter((market) => market.status !== "open")
    .toSorted((a, b) => a.unpaid_positions - b.unpaid_positions);
  for (const market of ended) {
    if (market.unpaid_positions === 0) {
      const item = `pool ${market.id}`;
      scans.delete(market.id);
      if (isResting(item) || refusedPools.has(market.id)) continue;
      return { kind: "job", items: [item], run: () => collectPool(wallet, market.id) };
    }
    const job = nextInList(wallet, market, isResting);
    if (job) return job;
  }
  return null;
}

/** The next step for a market that still owes payments: to pay traders of the page that was read last, or to
    read the next page. */
function nextInList(wallet: Wallet, market: Market, isResting: IsResting): Next | null {
  const item = `list ${market.id}`;
  const scan = scans.get(market.id);
  if (scan && scan.unpaid.length > 0)
    return { kind: "job", items: [], run: () => payNext(wallet, market.id, scan.unpaid) };
  if (scan && scan.start > 0 && scan.start < market.traders)
    return { kind: "job", items: [], run: () => readPage(market, scan) };
  /** Open positions after the last page mean that a payment failed, so all pages are read again. */
  if (isResting(item)) return null;
  return { kind: "job", items: [item], run: () => readPage(market, { start: 0, unpaid: [] }) };
}

async function payNext(wallet: Wallet, marketId: number, unpaid: string[]): Promise<void> {
  const traders = unpaid.splice(0, PAID_TOGETHER);
  const text = `paid positions in market ${marketId}: ${traders.length}`;
  await perform(wallet, text, claimMany(chain.contractId, marketId, traders));
}

async function readPage(market: Market, scan: Scan): Promise<void> {
  const traders = await readTraders(chain, market.id, scan.start);
  const keys = traders.map((trader) => ({ marketId: market.id, trader }));
  const positions = await readPositions(chain, keys);
  const unpaid = traders.filter((_, i) => positions[i]?.status === "open");
  /** An empty page is the end even if the trader count disagrees, so the scan always reaches it. */
  const start = traders.length === 0 ? market.traders : scan.start + traders.length;
  scans.set(market.id, { start, unpaid });
}

async function collectPool(wallet: Wallet, marketId: number): Promise<void> {
  const text = `collected the pool of market ${marketId}`;
  const sent = await perform(wallet, text, withdrawPool(chain.contractId, marketId));
  if (!sent.ok && sent.error.kind === "refused" && sent.error.reason === "TokenRefused")
    refusedPools.set(marketId, Date.now() + REFUSED_POOL_WAIT_MS);
}
