"use client";

import { useState } from "react";

import { planBill } from "@fair-guess/kit/bill";
import { situationOf } from "@fair-guess/kit/trade";

import { ArrowLink } from "@/components/landing/ArrowLink";
import { Segments } from "@/components/ui/Segments";
import { type BillMarket, mostBillCost } from "@/lib/bill-form";
import { formatDay, formatNumber, formatWholeMoney } from "@/lib/format";
import { formatEdge } from "@/lib/market-text";

import styles from "./BillScene.module.css";

const AMOUNT = 400_000;
const BUDGETS = [
  { value: "none", text: "No protection", dollars: 0 },
  { value: "some", text: "$250", dollars: 250 },
  { value: "more", text: "$500", dollars: 500 },
] as const;

type Budget = (typeof BUDGETS)[number]["value"];

/** The most that a bill in pesos can cost, at the prices of the live peso market. */
export function BillScene({ market, time }: { market: BillMarket; time: number }) {
  const [budget, setBudget] = useState<Budget>("more");
  const { source, closes_at: closes } = market;
  const situation = situationOf(market, null, time);
  const dollars = BUDGETS.find(({ value }) => value === budget)?.dollars ?? 0;
  const plan = dollars > 0 ? planBill(situation, source, AMOUNT, dollars) : null;
  return (
    <div className={styles.scene}>
      <h2 className={styles.title}>
        A bill of {formatNumber(AMOUNT, 0)} pesos costs at most{" "}
        <b className={plan ? styles.isLimited : ""}>
          {formatWholeMoney(mostBillCost(source, AMOUNT, plan?.trade ?? situation))}
        </b>
      </h2>
      <Segments label="Protection" options={BUDGETS} chosen={budget} onChoose={setBudget} />
      <p className={styles.note}>
        {plan ? "Protection is included. " : ""}The limit holds until {formatDay(closes)} and down to a rate
        of {formatEdge(source, source.first_edge - source.step)} pesos per dollar.
      </p>
      <ArrowLink href="/protect">Protect a bill</ArrowLink>
    </div>
  );
}
