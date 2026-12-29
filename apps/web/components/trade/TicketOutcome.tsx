import type { Quote } from "@fair-guess/kit/market";
import type { Estimate } from "@fair-guess/kit/trade";
import { toNumber } from "@fair-guess/kit/units";

import { Facts } from "@/components/ui/Facts";
import { formatCents, formatChance, formatMoney } from "@/lib/format";
import type { TicketAction } from "@/lib/ticket";

import styles from "./TicketOutcome.module.css";

type Props = {
  action: TicketAction;
  trade: { estimate: Estimate; shares: number };
  /** The contract's own numbers. The estimate stands in until they arrive. */
  quote: Quote | null;
  /** Of the chosen range, before and after this trade. */
  chance: { now: number; after: number };
};

const SMALLEST_AMOUNT = 0.005;

/** What a purchase can bring, or what a sale pays. */
export function TicketOutcome({ action, trade: { estimate, shares }, quote, chance }: Props) {
  const fee = quote ? toNumber(quote.fee) : estimate.fee;
  const cost = quote ? toNumber(quote.cost) : estimate.cost;
  const payment = quote ? toNumber(quote.payment) : estimate.payment;
  const price = { name: "Average price", value: formatCents(Math.abs(cost - fee) / shares) };
  const move = {
    name: "Chance after the trade",
    value: `${formatChance(chance.now)} → ${formatChance(chance.after)}`,
  };

  if (action === "buy") {
    return (
      <div className={styles.outcome}>
        <p className={styles.main}>
          To win <span>{formatMoney(shares)}</span>
        </p>
        <Facts
          facts={[
            move,
            price,
            { name: "Fee, 1%", value: formatMoney(fee) },
            { name: "Total", value: formatMoney(cost) },
          ]}
        />
      </div>
    );
  }
  /** Money above what the trader has spent stays in the market until the result. */
  const waiting = payment - cost;
  return (
    <div className={styles.outcome}>
      <p className={styles.main}>
        To receive <span>{formatMoney(-cost)}</span>
      </p>
      <Facts
        facts={[
          move,
          price,
          { name: "Fee, 1%", value: formatMoney(fee) },
          ...(waiting > SMALLEST_AMOUNT
            ? [
                { name: "Paid now", value: formatMoney(Math.max(0, -payment)) },
                { name: "Paid after the result", value: formatMoney(waiting) },
              ]
            : []),
        ]}
      />
    </div>
  );
}
