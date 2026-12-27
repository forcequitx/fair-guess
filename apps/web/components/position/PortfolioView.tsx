"use client";

import { ArrowsClockwiseIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";

import { toNumber } from "@fair-guess/kit/units";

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
import { profitOf, worthOf } from "@/lib/position";
import { profitPoints } from "@/lib/profit";
import { useOwnBalances, useOwnTrades } from "@/lib/stellar/own-account";
import { useWallet } from "@/lib/stellar/wallet";
import { useMarketTime } from "@/lib/use-known-markets";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./PortfolioView.module.css";

const LISTS = ["positions", "history"] as const;
const LIST_OPTIONS = [
  { value: "positions", text: "Positions" },
  { value: "history", text: "History" },
] as const;

/** What the connected wallet is worth, what it gained or lost, and every position and trade. */
export function PortfolioView() {
  const wallet = useWallet();
  const now = useMarketTime();
  const { value: balances } = useOwnBalances();
  const { value: own, hasFailed, readAgain } = useOwnTrades();
  const [list, chooseList] = useUrlChoice("list", LISTS);

  if (wallet.status === "reconnecting") return <PortfolioSkeleton />;
  if (wallet.status === "disconnected") return <PortfolioWithoutWallet />;
  const cash = balances ? toNumber(balances.usdc ?? 0n) : null;
  const invested = own ? own.positions.reduce((sum, each) => sum + worthOf(each, now), 0) : null;

  function renderList() {
    if (own) {
      return list === "positions" ? (
        <PositionList positions={own.positions} now={now} />
      ) : (
        <HistoryList positions={own.positions} events={own.events} now={now} />
      );
    }
    if (!hasFailed) return <PositionListSkeleton />;
    return (
      <div className={styles.frame}>
        <Placeholder
          icon={<WarningCircleIcon size={28} aria-hidden />}
          text="The positions could not be loaded"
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
        <WorthCard cash={cash} invested={invested} />
        <ProfitCard
          profit={own ? own.positions.reduce((sum, each) => sum + profitOf(each, now), 0) : null}
          points={own ? profitPoints(own.positions, own.events, now) : []}
          now={now}
        />
      </div>
      <Segments label="List" options={LIST_OPTIONS} chosen={list} onChoose={chooseList} />
      {renderList()}
    </div>
  );
}
