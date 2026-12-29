"use client";

import { TIMEFRAMES } from "@fair-guess/kit/timeframe";

import { MarketGrid } from "@/components/home/MarketGrid";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { matchesSearch, type Part, partOf, type Section } from "@/lib/market-list";
import { useResults } from "@/lib/use-results";

import styles from "./ResultList.module.css";

/** The markets of a section that have ended, the latest first. */
export function ResultList({ section, part, query }: { section: Section; part: Part; query: string }) {
  const results = useResults({
    kind: section === "all" ? null : section,
    timeframe: TIMEFRAMES.find((name) => name === part) ?? null,
  });
  const markets = results.markets?.filter(
    (market) => (part === "all" || partOf(market) === part) && matchesSearch(market, query),
  );

  return (
    <>
      <MarketGrid
        markets={markets ?? null}
        hasFailed={results.hasFailed && !results.isLoading}
        retry={
          <Button variant="secondary" onClick={results.readMore}>
            Try again
          </Button>
        }
        isSearch={query !== ""}
        {...(results.hasOlder && {
          noMatchText: `No match in the latest ${results.markets?.length} results`,
        })}
      />
      {markets && results.hasOlder && (
        <div className={styles.more}>
          {results.hasFailed && (
            <Notice tone="bad" isLive>
              <p>The older markets could not be loaded. Try again.</p>
            </Notice>
          )}
          <Button variant="secondary" isBusy={results.isLoading} onClick={results.readMore}>
            Show older markets
          </Button>
        </div>
      )}
    </>
  );
}
