"use client";

import { useSearchParams } from "next/navigation";

import { kindOf, stageOf } from "@fair-guess/kit/market";

import { FeaturedMarket } from "@/components/home/FeaturedMarket";
import { ListMenus } from "@/components/home/ListMenus";
import { MarketGrid } from "@/components/home/MarketGrid";
import { OpeningList } from "@/components/home/OpeningList";
import { Promotions } from "@/components/home/Promotions";
import { ResultList } from "@/components/home/ResultList";
import { MarketSearch } from "@/components/site/MarketSearch";
import { Chip } from "@/components/ui/Chip";
import { Notice } from "@/components/ui/Notice";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { withoutResult } from "@/lib/known-markets";
import {
  END_TIMES,
  endsIn,
  LIST_STATE_TEXT,
  LIST_STATES,
  marketOnTop,
  matchesSearch,
  openingsSoon,
  PART_TEXT,
  partOf,
  partsOf,
  type Section,
  SECTIONS,
  sortMarkets,
  SORTS,
} from "@/lib/market-list";
import { KIND_NAMES } from "@/lib/market-text";
import { inListOrder } from "@/lib/our-markets";
import { useKnownMarkets, useMarketTime } from "@/lib/use-known-markets";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./HomeView.module.css";

const TITLES: Record<Section, string> = { all: "All markets", ...KIND_NAMES };

/** The busiest open market on top, and below it all markets of the chosen section. */
export function HomeView() {
  const [section] = useUrlChoice("kind", SECTIONS);
  const [part, choosePart] = useUrlChoice("only", partsOf(section));
  const [state, chooseState] = useUrlChoice("state", LIST_STATES);
  const [endTime, chooseEndTime] = useUrlChoice("ends", END_TIMES);
  const [sort, chooseSort] = useUrlChoice("sort", SORTS);
  const query = (useSearchParams().get("q") ?? "").trim().toLowerCase();
  const known = useKnownMarkets();
  const now = useMarketTime();

  const isListOpen = state === "open";
  const ofSection = inListOrder(withoutResult(known)).filter(
    ({ source }) => section === "all" || kindOf(source) === section,
  );
  const ofPart = ofSection.filter((market) => part === "all" || partOf(market) === part);
  const found = ofPart.filter((market) => matchesSearch(market, query));
  const markets = found.filter(
    (market) =>
      (stageOf(market, now) === "open") === isListOpen && (!isListOpen || endsIn(market, endTime, now)),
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
          <div className={`${styles.chips} ${styles.states}`} role="group" aria-label="State of the markets">
            {LIST_STATES.map((option) => (
              <Chip key={option} isChosen={option === state} onClick={() => chooseState(option)}>
                {LIST_STATE_TEXT[option]}
              </Chip>
            ))}
          </div>
          {isListOpen && (
            <ListMenus endTime={endTime} onEndTime={chooseEndTime} sort={sort} onSort={chooseSort} />
          )}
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
        {state !== "ended" && known.hasList && !known.isComplete && (
          <div className={styles.incomplete}>
            <Notice tone="warning">
              <p>There are more open markets than this page can list. Some older ones are missing.</p>
            </Notice>
          </div>
        )}
        {state === "ended" && (
          <ResultList key={`${section} ${part} ${known.since}`} section={section} part={part} query={query} />
        )}
        {state === "soon" && known.hasList && (
          <OpeningList
            openings={openingsSoon(found, now)}
            section={section}
            isSearch={query !== ""}
            now={now}
          />
        )}
        {state !== "ended" && (state !== "soon" || !known.hasList) && (
          <MarketGrid
            markets={known.hasList ? sortMarkets(markets, isListOpen ? sort : "featured", now) : null}
            hasFailed={!known.hasList}
            retry={<RefreshButton />}
            isSearch={query !== ""}
            canCreate={isListOpen && (section === "crypto" || section === "currencies")}
            onShowAnyTime={isListOpen && endTime !== "any" ? () => chooseEndTime("any") : undefined}
          />
        )}
      </section>
    </>
  );
}
