"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { stageOf } from "@fair-guess/kit/market";
import type { ListedMarket } from "@fair-guess/kit/market-json";

import { Activity } from "@/components/market/Activity";
import { ForecastPanel } from "@/components/market/ForecastPanel";
import { MarketCounter } from "@/components/market/MarketCounter";
import { MarketHeading } from "@/components/market/MarketHeading";
import { MarketRules } from "@/components/market/MarketRules";
import { OutcomeList } from "@/components/market/OutcomeList";
import { ResultPanel } from "@/components/market/ResultPanel";
import { PositionPanel } from "@/components/position/PositionPanel";
import { UnknownPosition } from "@/components/position/UnknownPosition";
import { LastTrade } from "@/components/trade/LastTrade";
import { TradeTicket } from "@/components/trade/TradeTicket";
import { Tabs } from "@/components/ui/Tabs";
import type { Span } from "@/lib/market-text";
import { pickRange } from "@/lib/range-choice";
import { useOwnPosition } from "@/lib/stellar/own-account";
import { useTrade } from "@/lib/stellar/use-trade";
import type { TicketChoice } from "@/lib/ticket";
import { useMarketTime, useRate } from "@/lib/use-known-markets";
import { useMarketHistory } from "@/lib/use-market-history";
import { useTicket } from "@/lib/use-ticket";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./MarketView.module.css";

const INFO = ["rules", "activity"] as const;
const INFO_TABS = [
  { value: "rules", text: "Rules" },
  { value: "activity", text: "Activity" },
] as const;

/** The same width as in `MarketView.module.css`. */
const ONE_COLUMN = "(width < 1024px)";

/** Links to a market can choose the ranges, and open the ticket for a sale. */
function readStart(parameters: URLSearchParams, count: number): Partial<TicketChoice> {
  const action = parameters.get("action") === "sell" ? "sell" : "buy";
  const [first, last] = [Number(parameters.get("from") ?? NaN), Number(parameters.get("to") ?? NaN)];
  const isUsable = Number.isInteger(first) && Number.isInteger(last) && first >= 0 && first <= last;
  return isUsable && last < count ? { action, span: { first, last } } : {};
}

export function MarketBody({ market }: { market: ListedMarket }) {
  const parameters = useSearchParams();
  const now = useMarketTime();
  const rate = useRate(market.source);
  const own = useOwnPosition(market.id);
  const { position } = own;
  const trading = useTrade();
  const history = useMarketHistory(market);
  const events = history.value;
  const [info, chooseInfo] = useUrlChoice("info", INFO);
  const start = readStart(parameters, market.chances.length);
  /** The reason why the last trade failed does not belong to another one. */
  const ticket = useTicket(market, position, now, start, trading.clearProblem);
  const isOpen = stageOf(market, now) === "open";
  const aside = useRef<HTMLDivElement>(null);

  /** On a phone the ticket is below the chart. Whoever comes from a button such as "Buy at 51.3¢" has
      already chosen the range, so the page goes on to the ticket. */
  useEffect(() => {
    const isChosen = new URLSearchParams(window.location.search).has("from");
    if (isChosen && window.matchMedia(ONE_COLUMN).matches) aside.current?.scrollIntoView();
  }, []);

  /** On a phone the ticket is above the position, so a sale would start out of view. */
  function sell(span: Span): void {
    ticket.choose({ action: "sell", span });
    aside.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className={styles.parts}>
      <div className={styles.main}>
        <MarketHeading market={market} now={now} />
        <MarketCounter market={market} rate={rate} />
        <ForecastPanel
          market={market}
          events={events}
          hasFailed={history.hasFailed}
          onRetry={history.readAgain}
          rate={rate}
          now={now}
          chosen={isOpen ? ticket.span : null}
          onChoose={(span) => ticket.choose({ span })}
        />
      </div>
      <div ref={aside} className={styles.aside}>
        {isOpen ? (
          <TradeTicket market={market} ticket={ticket} own={own} trading={trading} now={now} />
        ) : (
          <>
            <LastTrade trading={trading} />
            <ResultPanel market={market} now={now} />
          </>
        )}
      </div>
      <div className={styles.rest}>
        {position && (
          <PositionPanel market={market} position={position} now={now} onSell={isOpen ? sell : null} />
        )}
        {!own.isKnown && own.hasFailed && <UnknownPosition onRetry={own.readAgain} />}
        <OutcomeList
          market={market}
          rate={rate}
          chosen={isOpen ? ticket.span : null}
          onPick={(range) => ticket.choose({ span: pickRange(ticket.span, range) })}
        />
        <section className={styles.info}>
          <Tabs label="About this market" options={INFO_TABS} chosen={info} onChoose={chooseInfo} />
          {info === "rules" ? (
            <MarketRules market={market} />
          ) : (
            <Activity
              market={market}
              events={events}
              hasFailed={history.hasFailed}
              onRetry={history.readAgain}
            />
          )}
        </section>
      </div>
    </div>
  );
}
