import type { Market } from "@fair-guess/kit/market";
import { toUnits } from "@fair-guess/kit/units";

/** Times are in seconds. */
const PERIOD = 24 * 60 * 60;
const MOST_LOST = toUnits(5_000);

/** What each pool lost, by the number of its market. A pool that earned money has a negative loss. After a
    restart the count starts at zero, because this process keeps nothing on the disk. */
const losses = new Map<number, { at: number; amount: bigint }>();
/** The markets whose loss is not known yet, as they were seen last. */
const awaited = new Map<number, Market>();

/** Notes what the pools of these markets lost. `markets` are all of the keeper's rounds with something left
    to settle, pay or collect. */
export function countLosses(markets: readonly Market[], now: number): void {
  for (const [id, { at }] of losses) if (at <= now - PERIOD) losses.delete(id);
  const listed = new Set(markets.map(({ id }) => id));
  for (const [id, market] of awaited) {
    if (listed.has(id) || now < market.closes_at) continue;
    /** Someone else collected the pool before its loss was seen. Counting the largest possible loss keeps
        anyone from hiding one in this way. */
    note(id, now, market.volume < market.backing ? market.volume : market.backing);
  }
  for (const market of markets) {
    if (losses.has(market.id)) continue;
    if (market.status === "open" || market.unpaid_positions > 0) awaited.set(market.id, market);
    else note(market.id, now, market.backing - market.vault);
  }
}

function note(id: number, at: number, amount: bigint): void {
  awaited.delete(id);
  losses.set(id, { at, amount });
}

/** Whether the rounds lost so much within a day that someone may be playing against the pools. */
export function hasLostTooMuch(): boolean {
  return [...losses.values()].reduce((sum, { amount }) => sum + amount, 0n) > MOST_LOST;
}
