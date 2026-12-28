import { StorefrontIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

import { CreatedMarketRow } from "@/components/position/CreatedMarketRow";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Placeholder } from "@/components/ui/Placeholder";
import type { CreatedMarket } from "@/lib/api";

import styles from "./PositionTable.module.css";

const PAGE_SIZE = 20;

type Props = {
  /** Newest first. */
  created: readonly CreatedMarket[];
  /** Unix seconds. */
  now: number;
};

/** Every market that the wallet created. */
export function CreatedMarketList({ created, now }: Props) {
  const [shown, setShown] = useState(PAGE_SIZE);
  if (created.length === 0) {
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<StorefrontIcon size={28} aria-hidden />}
          text="No markets yet"
          action={<ButtonLink href="/create">Create a market</ButtonLink>}
        />
      </div>
    );
  }
  return (
    <div className={styles.table}>
      <div className={`${styles.names} ${styles.created}`} aria-hidden>
        <span>Market</span>
        <span>Volume</span>
        <span>Pool</span>
        <span>Return</span>
      </div>
      <ul>
        {created.slice(0, shown).map((each) => (
          <CreatedMarketRow key={each.market.id} created={each} now={now} />
        ))}
      </ul>
      {created.length > shown && (
        <div className={styles.more}>
          <Button variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>
            Show more
          </Button>
        </div>
      )}
    </div>
  );
}
