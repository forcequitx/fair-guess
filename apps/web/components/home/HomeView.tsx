"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { kindOf, type Market, stageOf } from "@fair-guess/kit/market";

import { FeaturedMarket } from "@/components/home/FeaturedMarket";
import { MarketGrid } from "@/components/home/MarketGrid";
import { Promotions } from "@/components/home/Promotions";
import { ResultList } from "@/components/home/ResultList";
import { MarketSearch } from "@/components/site/MarketSearch";
import { Chip } from "@/components/ui/Chip";
import { Notice } from "@/components/ui/Notice";
import { withoutResult } from "@/lib/known-markets";
import {
  LIST_STATE_TEXT,
  LIST_STATES,
  marketOnTop,
  matchesSearch,
  mixParts,
  PART_TEXT,
  partOf,
  partsOf,
  type Section,
  SECTIONS,
} from "@/lib/market-list";
import { KIND_NAMES } from "@/lib/market-text";
import { inListOrder } from "@/lib/our-markets";
import { useKnownMarkets, useMarketTime } from "@/lib/use-known-markets";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./HomeView.module.css";

const TITLES: Record<Section, string> = { all: "All markets", ...KIND_NAMES };

/** The busiest open market on top, and below it all markets of the chosen section. */
export function HomeView() {
  const router = useRouter();
  const [section] = useUrlChoice("kind", SECTIONS);
  const [part, choosePart] = useUrlChoice("only", partsOf(section));
  const [state, chooseState] = useUrlChoice("state", LIST_STATES);
  const query = (useSearchParams().get("q") ?? "").trim().toLowerCase();
  const known = useKnownMarkets();
  const now = useMarketTime();

  const ofSection = inListOrder(withoutResult(known)).filter(
    ({ source }) => section === "all" || kindOf(source) === section,
  );
  const ofPart = ofSection.filter((market) => part === "all" || partOf(market) === part);
  const isOpen = (market: Market) => stageOf(market, now) === "open";
  const markets = ofPart.filter(
    (market) => isOpen(market) === (state === "open") && matchesSearch(market, query),
  );
  const onTop = marketOnTop(ofPart, now);
  /** A topic appears once there is a question about it. */
  const parts = partsOf(section).filter(
    (option) =>
      section !== "events" ||
      option === "all" ||
      option === part ||
      ofSection.some((market) => partOf(market) === option),
  );

  return (
    <>
      {query === "" && (
        <div className={`${styles.top} ${onTop ? styles.hasFeatured : ""}`}>
          {onTop && <FeaturedMarket key={onTop.id} market={onTop} />}
          <Promotions isBeside={onTop !== null} />
        </div>
      )}
      <section>
        <div className={styles.head}>
          <h1>{TITLES[section]}</h1>
          <div className={styles.chips} role="group" aria-label="State of the markets">
            {LIST_STATES.map((option) => (
              <Chip key={option} isChosen={option === state} onClick={() => chooseState(option)}>
                {LIST_STATE_TEXT[option]}
              </Chip>
            ))}
          </div>
          {section !== "all" && (
            <div
              className={`${styles.chips} ${styles.parts}`}
              role="group"
              aria-label={section === "events" ? "Topic" : "Length of the markets"}
            >
              {parts.map((option) => (
                <Chip key={option} isChosen={option === part} onClick={() => choosePart(option)}>
                  {PART_TEXT[option]}
                </Chip>
              ))}
            </div>
          )}
          <div className={styles.search}>
            <MarketSearch />
          </div>
        </div>
        {state === "ended" ? (
          <ResultList key={`${section} ${part} ${known.since}`} section={section} part={part} query={query} />
        ) : (
          <MarketGrid
            markets={known.hasList ? mixParts(markets) : null}
            hasFailed={!known.hasList}
            onRetry={() => router.refresh()}
            isSearch={query !== ""}
            canCreate={state === "open" && (section === "crypto" || section === "currencies")}
          />
        )}
      </section>
      {known.hasList && !known.isComplete && (
        <Notice tone="warning">
          <p>There are more open markets than this page can list. Some older ones are missing.</p>
        </Notice>
      )}
    </>
  );
}
