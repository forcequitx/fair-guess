import { ChartLineIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";

import type { Market } from "@fair-guess/kit/market";

import { ActivitySkeleton } from "@/components/market/ActivitySkeleton";
import { Button } from "@/components/ui/Button";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Placeholder } from "@/components/ui/Placeholder";
import type { HistoryEvent } from "@/lib/api";
import { transactionUrl } from "@/lib/explorer";
import { formatMoney, formatNumber, formatTime, shortAddress } from "@/lib/format";
import { spanLabel } from "@/lib/market-text";

import styles from "./Activity.module.css";

const NEWEST = 100;

type Props = {
  market: Market;
  /** `undefined` while they load. */
  events: readonly HistoryEvent[] | undefined;
  hasFailed: boolean;
  onRetry: () => void;
};

/** The latest trades, the result and the payments of a market, each with its transaction. */
export function Activity({ market, events, hasFailed, onRetry }: Props) {
  function renderContent() {
    if (!events) {
      if (!hasFailed) return <ActivitySkeleton />;
      return (
        <Placeholder
          icon={<WarningCircleIcon size={24} aria-hidden />}
          text="The activity could not be loaded"
          action={
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      );
    }
    const shown = events.filter(({ type }) => type !== "opened").slice(0, NEWEST);
    if (shown.length === 0) {
      return <Placeholder icon={<ChartLineIcon size={24} aria-hidden />} text="No trades yet" />;
    }
    return (
      <ul className={`slim-scroll ${styles.list}`}>
        {shown.map((event) => (
          <li key={event.id} className={styles.row}>
            <span className={styles.what}>{describe(event, market)}</span>
            <span className={styles.amount}>
              {event.amount !== null && formatMoney(event.amount < 0n ? -event.amount : event.amount)}
            </span>
            <span className={styles.muted}>
              {formatTime(event.time)}
              {event.trader && ` · ${shortAddress(event.trader)}`}
            </span>
            <span className={styles.link}>
              <ExternalLink href={transactionUrl(event.hash)}>Transaction</ExternalLink>
            </span>
          </li>
        ))}
      </ul>
    );
  }
  return <div className={styles.box}>{renderContent()}</div>;
}

/** Such as "Bought 115.40 shares of 19.00 – 20.00". One trade can also cover ranges that lie apart. */
function describe({ type, orders }: HistoryEvent, { source, chances, status }: Market): string {
  if (type === "claimed") return "Payout sent";
  if (type !== "traded") return status === "refunded" ? "Market refunded" : "Market settled";
  const [first, second, ...others] = orders ?? [];
  if (!first) return "Trade";
  const verb = first.shares < 0 ? "Sold" : "Bought";
  if (others.length > 0) return `${verb} shares of ${others.length + 2} different ranges`;
  const parts = [first, ...(second ? [second] : [])].map((part) => spanLabel(source, chances.length, part));
  return `${verb} ${formatNumber(Math.abs(first.shares), 2)} shares of ${parts.join(" and ")}`;
}
