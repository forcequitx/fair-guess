import { BriefcaseIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

import { PositionRow } from "@/components/position/PositionRow";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Placeholder } from "@/components/ui/Placeholder";
import type { OwnPosition } from "@/lib/api";
import { dueOf, isSoldOut } from "@/lib/position";

import styles from "./PositionTable.module.css";

const PAGE_SIZE = 20;

type Props = {
  positions: readonly OwnPosition[];
  /** Unix seconds. */
  now: number;
};

/** Payouts to collect come first, then what can still win, then the rest. */
function rankOf({ market, position }: OwnPosition): number {
  if (market.status === "open") return isSoldOut(position) ? 2 : 1;
  return position.status !== "paid" && dueOf(market, position) > 0n ? 0 : 2;
}

/** Everything the wallet has or had, newest market first within each group. */
export function PositionList({ positions, now }: Props) {
  const [shown, setShown] = useState(PAGE_SIZE);
  if (positions.length === 0) {
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<BriefcaseIcon size={28} aria-hidden />}
          text="No positions yet"
          action={<ButtonLink href="/markets">View markets</ButtonLink>}
        />
      </div>
    );
  }
  const sorted = positions.toSorted((a, b) => rankOf(a) - rankOf(b));
  return (
    <div className={styles.table}>
      <div className={`${styles.names} ${styles.positions}`} aria-hidden>
        <span>Market</span>
        <span>Avg → Now</span>
        <span>Traded</span>
        <span>To win</span>
        <span>Value</span>
      </div>
      <ul>
        {sorted.slice(0, shown).map(({ market, position }) => (
          <PositionRow key={market.id} market={market} position={position} now={now} />
        ))}
      </ul>
      {positions.length > shown && (
        <div className={styles.more}>
          <Button variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>
            Show more
          </Button>
        </div>
      )}
    </div>
  );
}
