import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

import { HistoryRow } from "@/components/position/HistoryRow";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import type { HistoryEvent, OwnPosition } from "@/lib/api";

import styles from "./PositionTable.module.css";

const PAGE_SIZE = 20;

type Props = {
  positions: readonly OwnPosition[];
  /** Newest first. */
  events: readonly HistoryEvent[];
  /** Unix seconds. */
  now: number;
};

/** Every trade and payout of the wallet, each with its transaction. */
export function HistoryList({ positions, events, now }: Props) {
  const [shown, setShown] = useState(PAGE_SIZE);
  if (events.length === 0) {
    return (
      <div className={styles.frame}>
        <Placeholder icon={<ClockCounterClockwiseIcon size={28} aria-hidden />} text="No trades yet" />
      </div>
    );
  }
  const markets = new Map(positions.map(({ market }) => [market.id, market]));
  return (
    <div className={styles.table}>
      <div className={`${styles.names} ${styles.history}`} aria-hidden>
        <span>Activity</span>
        <span>Market</span>
        <span>Value</span>
        <span>Time</span>
      </div>
      <ul>
        {events.slice(0, shown).map((event) => {
          const market = markets.get(event.market_id);
          return market && <HistoryRow key={event.id} market={market} event={event} now={now} />;
        })}
      </ul>
      {events.length > shown && (
        <div className={styles.more}>
          <Button variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>
            Show more
          </Button>
        </div>
      )}
    </div>
  );
}
