import type { MarketStage } from "@fair-guess/kit/market";

import { STAGE_TEXT } from "@/lib/market-text";

import styles from "./StageMark.module.css";

/** The state of a market in words, in the colour of that state. */
export function StageMark({ stage }: { stage: MarketStage }) {
  return <span className={`${styles.mark} ${styles[stage]}`}>{STAGE_TEXT[stage]}</span>;
}
