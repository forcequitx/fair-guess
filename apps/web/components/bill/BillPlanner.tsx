"use client";

import { CalendarBlankIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useDeferredValue, useState } from "react";

import { BillForm } from "@/components/bill/BillForm";
import { BillFrame } from "@/components/bill/BillFrame";
import { BillOffer } from "@/components/bill/BillOffer";
import { LastTrade } from "@/components/trade/LastTrade";
import { Placeholder } from "@/components/ui/Placeholder";
import { RefreshButton } from "@/components/ui/RefreshButton";
import {
  billAmount,
  type BillInput,
  billMarkets,
  billQuestion,
  endOfDay,
  EXAMPLE_BILL,
  toDateText,
} from "@/lib/bill-form";
import { formatDay } from "@/lib/format";
import { withoutResult } from "@/lib/known-markets";
import { useTrade } from "@/lib/stellar/use-trade";
import { parseNumber } from "@/lib/ticket";
import { useKnownMarkets, useMarketTime } from "@/lib/use-known-markets";

/** What a bill can cost on the left, and the bill with its protection on the right. */
export function BillPlanner() {
  const known = useKnownMarkets();
  const now = useMarketTime();
  const trading = useTrade();
  const [bill, setBill] = useState<BillInput>(EXAMPLE_BILL);
  /** Planning takes a moment, so it follows the typing instead of blocking it. */
  const planned = useDeferredValue(bill);

  const candidates = billMarkets(withoutResult(known), bill.currency, now);
  const longest = candidates.at(-1);
  const dateText = bill.pickedDate ?? (longest ? toDateText(longest.closes_at) : "");
  const paymentDay = endOfDay(dateText);
  const market =
    paymentDay === null ? undefined : candidates.findLast(({ closes_at }) => closes_at <= paymentDay);
  const amount = billAmount(planned);
  const budget = parseNumber(planned.budget);
  const title = billQuestion(bill, market?.closes_at ?? null);

  /** The reason why the last trade failed does not belong to another bill. */
  function change(part: Partial<BillInput>): void {
    trading.clearProblem();
    setBill({ ...bill, ...part });
  }

  const form = <BillForm bill={bill} dateText={dateText} onChange={change} />;

  function renderEmpty(content: ReactNode) {
    const ticket = (
      <>
        {form}
        <LastTrade trading={trading} />
      </>
    );
    return (
      <BillFrame currency={bill.currency} title={title} ticket={ticket}>
        {content}
      </BillFrame>
    );
  }

  if (!known.hasList) {
    return renderEmpty(
      <Placeholder
        icon={<WarningCircleIcon size={28} aria-hidden />}
        text="The markets could not be loaded"
        action={<RefreshButton />}
      />,
    );
  }
  if (!market || paymentDay === null) {
    const text = longest
      ? `No market covers this date yet. The next one settles on ${formatDay(candidates[0]?.closes_at ?? 0)}.`
      : "No open market for this currency";
    return renderEmpty(<Placeholder icon={<CalendarBlankIcon size={28} aria-hidden />} text={text} />);
  }
  return (
    <BillOffer
      key={market.id}
      currency={bill.currency}
      title={title}
      market={market}
      trading={trading}
      bill={amount !== null && budget >= 1 ? { amount, budget } : null}
      paymentDay={paymentDay}
      now={now}
      form={form}
    />
  );
}
