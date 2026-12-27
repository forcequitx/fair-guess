import { type Market, type Position, stageOf } from "@fair-guess/kit/market";
import { situationOf } from "@fair-guess/kit/trade";
import { toNumber } from "@fair-guess/kit/units";

import { formatChange, formatMoney } from "@/lib/format";
import { dueOf, holdingsOf, valueOf } from "@/lib/position";

import styles from "./PositionMoney.module.css";

const SMALLEST_AMOUNT = 0.005;

/** The money side of a position in a few numbers, for its market at this moment. */
export function PositionMoney(props: { market: Market; position: Position; now: number }) {
  const { market, position, now } = props;
  const stage = stageOf(market, now);
  const spent = toNumber(position.cost);
  /** Sales can return more than was paid. The rest waits in the market for the result. */
  const waiting = Math.max(0, -spent);

  function describe(): { name: string; value: string; tone?: string | undefined }[] {
    if (position.status === "paid") {
      const name = stage === "refunded" ? "Refunded" : "Received";
      return [{ name, value: formatMoney(position.payout) }];
    }
    if (stage === "settled" || stage === "refunded") {
      return [
        { name: "Paid in", value: formatMoney(Math.max(0, spent)) },
        { name: stage === "refunded" ? "Refund" : "Payout", value: formatMoney(dueOf(market, position)) },
      ];
    }
    const value = valueOf(situationOf(market, position, now), holdingsOf(position.shares));
    const change = value - spent;
    return [
      { name: "Paid in", value: formatMoney(Math.max(0, spent)) },
      ...(stage === "open"
        ? [
            { name: "Value now", value: formatMoney(value) },
            {
              name: "Gain or loss",
              value: formatChange(change),
              tone: change >= 0 ? styles.gain : styles.loss,
            },
          ]
        : []),
      ...(waiting > SMALLEST_AMOUNT ? [{ name: "Paid after the result", value: formatMoney(waiting) }] : []),
      { name: "To win, at most", value: formatMoney(Math.max(...position.shares) + waiting) },
    ];
  }

  return (
    <dl className={styles.money}>
      {describe().map(({ name, value, tone }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd className={tone}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
