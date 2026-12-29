"use client";

import { ArrowsClockwiseIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";

import { CreatedMarketList } from "@/components/position/CreatedMarketList";
import { CreatedMarketListSkeleton } from "@/components/position/CreatedMarketListSkeleton";
import { HistoryList } from "@/components/position/HistoryList";
import { PortfolioSkeleton } from "@/components/position/PortfolioSkeleton";
import { PortfolioWithoutWallet } from "@/components/position/PortfolioWithoutWallet";
import { PositionList } from "@/components/position/PositionList";
import { PositionListSkeleton } from "@/components/position/PositionListSkeleton";
import { ProfitCard } from "@/components/position/ProfitCard";
import { WorthCard } from "@/components/position/WorthCard";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { Segments } from "@/components/ui/Segments";
import { poolProfitOf } from "@/lib/created-market";
import { profitOf } from "@/lib/position";
import { profitPoints } from "@/lib/profit";
import { useOwnMarkets, useOwnTrades } from "@/lib/stellar/own-account";
import { amountOf, sumOf, useOwnWorth } from "@/lib/stellar/use-own-worth";
import { useWallet } from "@/lib/stellar/wallet";
import { useMarketTime } from "@/lib/use-known-markets";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./PortfolioView.module.css";

const LISTS = ["positions", "markets", "history"] as const;
const LIST_OPTIONS = [
  { value: "positions", text: "Positions" },
  { value: "markets", text: "Markets" },
  { value: "history", text: "History" },
] as const;

/** What the connected wallet is worth, what it gained or lost, and every position, created market and trade. */
export function PortfolioView() {
  const wallet = useWallet();
  const now = useMarketTime();
  const worth = useOwnWorth();
  const { value: own, ...ownRead } = useOwnTrades();
  const { value: created, ...createdRead } = useOwnMarkets();
  const [list, chooseList] = useUrlChoice("list", LISTS);

  if (wallet.status === "reconnecting") return <PortfolioSkeleton />;
  if (wallet.status === "disconnected") return <PortfolioWithoutWallet />;
  const profit = sumOf([
    amountOf(own, ownRead.hasFailed, ({ positions }) =>
      positions.reduce((sum, each) => sum + profitOf(each, now), 0),
    ),
    amountOf(created, createdRead.hasFailed, (markets) =>
      markets.reduce((sum, each) => sum + (poolProfitOf(each) ?? 0), 0),
    ),
  ]);

  function renderList() {
    if (list === "markets") {
      if (created) return <CreatedMarketList created={created} now={now} />;
      if (!createdRead.hasFailed) return <CreatedMarketListSkeleton />;
      return renderFailure("The markets could not be loaded", createdRead.readAgain);
    }
    if (own) {
      return list === "positions" ? (
        <PositionList positions={own.positions} now={now} />
      ) : (
        <HistoryList positions={own.positions} events={own.events} now={now} />
      );
    }
    if (!ownRead.hasFailed) return <PositionListSkeleton />;
    return renderFailure("The positions could not be loaded", ownRead.readAgain);
  }

  function renderFailure(text: string, readAgain: () => void) {
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<WarningCircleIcon size={28} aria-hidden />}
          text={text}
          action={
            <Button
              variant="secondary"
              icon={<ArrowsClockwiseIcon size={18} aria-hidden />}
              onClick={readAgain}
            >
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.cards}>
        <WorthCard {...worth} />
        <ProfitCard
          profit={profit}
          points={own && created ? profitPoints(own, created, now) : []}
          now={now}
        />
      </div>
      <Segments label="List" options={LIST_OPTIONS} chosen={list} onChoose={chooseList} />
      {renderList()}
    </div>
  );
}
