import { ClockCountdownIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";

import type { NextOpening } from "@fair-guess/kit/opening";

import { OpeningCard } from "@/components/home/OpeningCard";
import { Placeholder } from "@/components/ui/Placeholder";
import type { Section } from "@/lib/market-list";

import styles from "./MarketGrid.module.css";

type Props = { openings: readonly NextOpening[]; section: Section; isSearch: boolean; now: number };

/** The markets that open next, the first on top. */
export function OpeningList({ openings, section, isSearch, now }: Props) {
  if (openings.length === 0) {
    const Icon = isSearch ? MagnifyingGlassIcon : ClockCountdownIcon;
    return (
      <div className={styles.frame}>
        <Placeholder icon={<Icon size={28} aria-hidden />} text={emptyText(section, isSearch)} />
      </div>
    );
  }
  return (
    <ul className={styles.grid}>
      {openings.map((opening) => {
        const { id, source } = opening.last;
        if (source.kind !== "price") return null;
        return (
          <li key={id}>
            <OpeningCard opening={opening} source={source} now={now} />
          </li>
        );
      })}
    </ul>
  );
}

function emptyText(section: Section, isSearch: boolean): string {
  if (isSearch) return "No market matches this search";
  if (section === "events") return "Event markets open without a fixed time";
  return "No market opens in the next 24 hours";
}
