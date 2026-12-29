"use client";

import { UmbrellaIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useState } from "react";

import { billCosts, lowestRate, planBill } from "@fair-guess/kit/bill";
import { estimateTrade, situationOf } from "@fair-guess/kit/trade";
import { toNumber } from "@fair-guess/kit/units";

import { BillCosts } from "@/components/bill/BillCosts";
import { BillFrame } from "@/components/bill/BillFrame";
import { BillLimit } from "@/components/bill/BillLimit";
import { PayoutNotice } from "@/components/bill/PayoutNotice";
import { DoneNotice } from "@/components/trade/DoneNotice";
import { TradeButton } from "@/components/trade/TradeButton";
import { Facts } from "@/components/ui/Facts";
import { Notice } from "@/components/ui/Notice";
import { Placeholder } from "@/components/ui/Placeholder";
import {
  type BillCurrency,
  type BillMarket,
  billName,
  billRows,
  coveredSpan,
  mostBillCost,
  toDateText,
  usualCost,
} from "@/lib/bill-form";
import { formatDay, formatMoney } from "@/lib/format";
import { assetName, formatEdge } from "@/lib/market-text";
import { useOwnPosition } from "@/lib/stellar/own-account";
import { useQuote } from "@/lib/stellar/use-quote";
import type { Trading } from "@/lib/stellar/use-trade";
import { useAddress } from "@/lib/stellar/wallet";
import { useRate } from "@/lib/use-known-markets";

import styles from "./BillOffer.module.css";

type Bill = {
  amount: number;
  /** The most the visitor wants to spend, in dollars. */
  budget: number;
};

type Props = {
  currency: BillCurrency;
  title: string;
  market: BillMarket;
  trading: Trading;
  /** `null` until both numbers of the form can be used. */
  bill: Bill | null;
  /** The end of the day the bill is paid, in Unix seconds. */
  paymentDay: number;
  /** Unix seconds. */
  now: number;
  /** The fields that describe the bill. */
  form: ReactNode;
};

/** Trades have made the protection expensive when it costs this many times the usual price. */
const EXPENSIVE_FACTOR = 2;

/** The trade that puts the lowest limit on the cost of one bill, and that cost at different rates. */
export function BillOffer({ currency, title, market, trading, bill, paymentDay, now, form }: Props) {
  const address = useAddress();
  const { position } = useOwnPosition(market.id);
  const rate = useRate(market.source);
  /** The plan keeps to one moment, so that it does not change while the visitor reads it. */
  const [plannedAt] = useState(now);
  /** The last trade from this page, and the bill it was for. */
  const [done, setDone] = useState<(Bill & { hash: string }) | null>(null);
  const isDone = done !== null && done.amount === bill?.amount && done.budget === bill.budget;

  const { source } = market;
  const situation = situationOf(market, position, now);
  const plan =
    bill && !isDone
      ? planBill(situationOf(market, position, plannedAt), source, bill.amount, bill.budget)
      : null;
  const estimate = plan ? estimateTrade(situation, plan.trade.orders) : null;
  const quote = useQuote({
    market,
    trader: address,
    orders: plan?.trade.orders ?? null,
    now,
  });
  const held = estimate ?? situation;
  const cost = quote?.ok ? toNumber(quote.value.cost) : (estimate?.cost ?? 0);
  const fee = quote?.ok ? toNumber(quote.value.fee) : (estimate?.fee ?? 0);
  const closesOnTheDay = toDateText(market.closes_at) === toDateText(paymentDay);
  const usual = estimate && rate !== null ? usualCost(market, estimate.orders, rate, now) : null;
  const isExpensive = usual !== null && cost > EXPENSIVE_FACTOR * usual;
  const doneText = `The ${billName(currency, bill?.amount ?? null)} is protected.`;

  const ticket = (
    <>
      {form}
      <div className={styles.order}>
        {plan && (
          <Facts
            facts={[
              { name: "Shares", value: formatMoney(cost - fee) },
              { name: "Fee, 1%", value: formatMoney(fee) },
              { name: "Total", value: formatMoney(cost) },
            ]}
          />
        )}
        {isDone ? (
          <DoneNotice text={doneText} hash={done.hash} />
        ) : (
          <TradeButton
            market={market}
            trading={trading}
            orders={plan?.trade.orders ?? null}
            quote={quote}
            label="Protect this bill"
            doneText={doneText}
            onDone={(hash) => bill && setDone({ hash, ...bill })}
          />
        )}
      </div>
    </>
  );

  return (
    <>
      <BillFrame currency={currency} title={title} ticket={ticket}>
        {bill ? (
          <BillLimit
            market={market}
            amount={bill.amount}
            most={mostBillCost(source, bill.amount, held)}
            mostWithout={Math.max(...billCosts(source, market.chances.length, bill.amount))}
            lowest={formatEdge(source, lowestRate(source))}
            covered={coveredSpan(held.shares)}
          />
        ) : (
          <Placeholder icon={<UmbrellaIcon size={28} aria-hidden />} text="Enter a bill and a budget" />
        )}
      </BillFrame>
      <div className={styles.notices}>
        {bill && !plan && !isDone && (
          <Notice>
            <p>This budget is too small to lower the highest cost of the bill.</p>
          </Notice>
        )}
        {isExpensive && (
          <Notice tone="warning">
            <p>
              Earlier trades have made this protection expensive. At the usual moves of the{" "}
              {assetName(currency)}, the same shares would cost about {formatMoney(usual)}.
            </p>
          </Notice>
        )}
        {bill && situation.shares.some((shares) => shares > 0) && (
          <Notice>
            <p>
              The shares that this wallet already holds count for this bill. For several bills, enter their
              sum.
            </p>
          </Notice>
        )}
        {!closesOnTheDay && (
          <Notice tone="warning">
            <p>
              This market settles on {formatDay(market.closes_at)}, before the payment date. Later changes of
              the rate are not covered.
            </p>
          </Notice>
        )}
        <PayoutNotice />
      </div>
      {bill && <BillCosts market={market} rows={billRows(source, bill.amount, held)} />}
    </>
  );
}
