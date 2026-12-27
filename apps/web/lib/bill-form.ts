import { billCosts } from "@fair-guess/kit/bill";
import { type PriceSource, stageOf } from "@fair-guess/kit/market";
import type { ListedMarket } from "@fair-guess/kit/market-json";
import type { Situation } from "@fair-guess/kit/trade";
import { rangeAt } from "@fair-guess/kit/ranges";

import { formatNumber, formatShortDay } from "@/lib/format";
import type { Span } from "@/lib/market-text";
import { isOurs } from "@/lib/our-markets";
import { parseNumber } from "@/lib/ticket";

export type BillCurrency = "MXN" | "BRL";

export const BILL_CURRENCIES: readonly { value: BillCurrency; text: string; unit: string }[] = [
  { value: "MXN", text: "Pesos", unit: "pesos" },
  { value: "BRL", text: "Reais", unit: "reais" },
];

/** What stands in the fields. */
export type BillInput = {
  amount: string;
  currency: BillCurrency;
  budget: string;
  /** `null` until the visitor picks a day. Until then it is the day the longest market closes. */
  pickedDate: string | null;
};

/** The peso example from the guide is filled in to start with. */
export const EXAMPLE_BILL: BillInput = {
  amount: "400,000",
  currency: "MXN",
  budget: "500",
  pickedDate: null,
};

const LARGEST_BILL = 1e12;

/** The size of the bill in its own currency. `null` when it cannot be planned for. */
export function billAmount({ amount }: BillInput): number | null {
  const size = parseNumber(amount);
  return size > 0 && size <= LARGEST_BILL ? size : null;
}

/** The question that the page answers. `closesAt` is when the market for the bill gets its result. */
export function billQuestion(bill: BillInput, closesAt: number | null): string {
  const unit = BILL_CURRENCIES.find(({ value }) => value === bill.currency)?.unit ?? "";
  const size = billAmount(bill);
  const what = size === null ? `a bill in ${unit}` : `a bill of ${formatNumber(size, 0)} ${unit}`;
  return `What can ${what} cost${closesAt === null ? "" : ` on ${formatShortDay(closesAt)}`}?`;
}

export type BillMarket = ListedMarket & { source: PriceSource };

/** The open markets of Fair Guess for one currency, the first to close on top. */
export function billMarkets(
  markets: readonly ListedMarket[],
  currency: BillCurrency,
  now: number,
): BillMarket[] {
  return markets
    .filter(
      (market): market is BillMarket =>
        market.source.kind === "price" &&
        market.source.asset === currency &&
        isOurs(market) &&
        stageOf(market, now) === "open",
    )
    .toSorted((a, b) => a.closes_at - b.closes_at);
}

/** The value of a date field for a moment, in the visitor's own time zone. */
export function toDateText(seconds: number): string {
  const date = new Date(seconds * 1000);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The last second of the day in a date field, or `null` when the field is empty. */
export function endOfDay(text: string): number | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)?.slice(1).map(Number);
  if (!parts) return null;
  const [year = 0, month = 1, day = 1] = parts;
  return Math.floor(new Date(year, month - 1, day, 23, 59, 59).getTime() / 1000);
}

/** What a trader holds, and the money that is still in it. */
type Held = Pick<Situation, "shares" | "spent">;

/** A bill at the rate where a range begins, which is where it costs most within that range. */
export type BillRow = { range: number; rate: number; without: number; with: number };

/** One row for each range that has a lower edge, from the strongest foreign currency to the weakest. */
export function billRows(source: PriceSource, amount: number, { shares, spent }: Held): BillRow[] {
  const costs = billCosts(source, shares.length, amount);
  return costs.flatMap((cost, i) => {
    const { low } = rangeAt(source, shares.length, i);
    if (low === null) return [];
    return [{ range: i, rate: low, without: cost, with: cost + spent - (shares[i] ?? 0) }];
  });
}

/** The neighbouring ranges, from the lowest that is held, that pay for a bill. `null` when nothing is held. */
export function coveredSpan(shares: readonly number[]): Span | null {
  const first = shares.findIndex((held) => held > 0);
  if (first === -1) return null;
  const end = shares.findIndex((held, i) => i > first && held <= 0);
  return { first, last: (end === -1 ? shares.length : end) - 1 };
}

/** The most that the bill can cost together with what is held, down to the lowest rate that counts. */
export function mostBillCost(source: PriceSource, amount: number, { shares, spent }: Held): number {
  const costs = billCosts(source, shares.length, amount);
  return spent + Math.max(...costs.map((cost, i) => cost - (shares[i] ?? 0)));
}
