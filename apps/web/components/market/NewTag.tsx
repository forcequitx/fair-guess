"use client";

import type { Market } from "@fair-guess/kit/market";
import { isNew } from "@fair-guess/kit/opening";

import { useMarketTime } from "@/lib/use-known-markets";

import styles from "./NewTag.module.css";

/** Marks a market that opened a short while ago, and shows nothing for all others. */
export function NewTag({ market }: { market: Market }) {
  const now = useMarketTime();
  return isNew(market, now) && <span className={styles.tag}>New</span>;
}
