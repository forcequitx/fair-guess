"use client";

import { useState } from "react";

import { BillCostCard } from "@/components/bill/BillCostCard";
import { Button } from "@/components/ui/Button";
import type { BillMarket, BillRow } from "@/lib/bill-form";

import styles from "./BillCosts.module.css";

/** Two rows of cards on a wide screen. */
const FEW = 8;

/** Some of the rows, at equal distances, with the first and the last. */
function spread(rows: readonly BillRow[]): BillRow[] {
  if (rows.length <= FEW) return [...rows];
  return Array.from({ length: FEW }, (_, i) => rows[Math.round((i * (rows.length - 1)) / (FEW - 1))]).filter(
    (row) => row !== undefined,
  );
}

/** What the bill costs at different rates, one card for each. */
export function BillCosts({ market, rows }: { market: BillMarket; rows: readonly BillRow[] }) {
  const [hasAll, setHasAll] = useState(false);
  return (
    <section>
      <h2 className={styles.title}>Cost at each rate</h2>
      <ul className={styles.grid}>
        {(hasAll ? rows : spread(rows)).map((row) => (
          <li key={row.rate}>
            <BillCostCard market={market} row={row} />
          </li>
        ))}
      </ul>
      {rows.length > FEW && (
        <div className={styles.more}>
          <Button variant="secondary" onClick={() => setHasAll(!hasAll)}>
            {hasAll ? "Show fewer rates" : "Show all rates"}
          </Button>
        </div>
      )}
    </section>
  );
}
