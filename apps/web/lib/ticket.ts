import { buy, type Estimate, mostToSpend, sell, type Situation, SMALLEST_TRADE } from "@fair-guess/kit/trade";

import { formatExactNumber, formatMoney } from "@/lib/format";
import type { Span } from "@/lib/market-text";
import { rangesOf } from "@/lib/range-choice";

export type TicketAction = "buy" | "sell";

/** The shares of a choice pay when the result falls inside its span. */
export type TicketChoice = { action: TicketAction; span: Span };

export type TicketPlan = { ok: true; estimate: Estimate; shares: number } | { ok: false; problem: string };

const SMALLEST_PURCHASE = 1;
/** Ten times the lowest chance that the contract accepts. */
const SQUEEZED_CHANCE = 1e-5;

/** Whether one of these ranges is so unlikely that the contract refuses most purchases of the others. */
export function isSqueezed(chances: readonly number[]): boolean {
  return Math.min(...chances) < SQUEEZED_CHANCE;
}

/** `NaN` when the text is not one plain number. A comma only separates thousands: many countries write
    one and a half as "1,5", which must not become 15. */
export function parseNumber(text: string): number {
  const plain = text.replaceAll(/[\s$%]/g, "");
  const isNumber = /^((\d+|\d{1,3}(,\d{3})+)\.?\d*|\.\d+)$/.test(plain);
  return isNumber ? Number(plain.replaceAll(",", "")) : NaN;
}

/** How many shares can be sold: as many as the trader holds of every range. */
export function mostToSell({ shares }: Pick<Situation, "shares">, span: Span): number {
  return Math.min(...rangesOf(span).map((i) => shares[i] ?? 0));
}

/** The trade behind the typed number, which is dollars for a purchase and shares for a sale.
    `null` while nothing is typed. */
export function planTicket(situation: Situation, choice: TicketChoice, text: string): TicketPlan | null {
  if (text.trim() === "") return null;
  const number = parseNumber(text);
  const refuse = (problem: string) => ({ ok: false, problem }) as const;
  if (Number.isNaN(number)) return refuse("Enter a number, such as 12.50.");
  const ranges = rangesOf(choice.span);

  if (choice.action === "sell") {
    const most = mostToSell(situation, choice.span);
    if (number > most) return refuse(`The wallet holds ${formatExactNumber(most)} of these shares.`);
    if (number === 0) return null;
    const estimate = sell(situation, ranges, number);
    if (-estimate.cost < SMALLEST_TRADE) return refuse("A sale must be worth at least $0.10.");
    return { ok: true, estimate, shares: number };
  }

  if (number === 0) return null;
  if (ranges.length === situation.shares.length) {
    return refuse("This choice covers every result. Choose fewer ranges.");
  }
  if (number < SMALLEST_PURCHASE) return refuse(`Enter at least ${formatMoney(SMALLEST_PURCHASE)}.`);
  const most = mostToSpend(situation, ranges);
  if (number > most) {
    const limit = `This choice can take at most ${formatMoney(Math.floor(most))}.`;
    const others = situation.pool.chances.filter((_, i) => !ranges.includes(i));
    return refuse(isSqueezed(others) ? `${limit} $1 on the least likely range makes room.` : limit);
  }
  const estimate = buy(situation, ranges, number);
  return { ok: true, estimate, shares: estimate.orders[0]?.shares ?? 0 };
}
