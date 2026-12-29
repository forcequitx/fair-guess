import { PortfolioWithoutWallet } from "@/components/position/PortfolioWithoutWallet";
import { PositionListSkeleton } from "@/components/position/PositionListSkeleton";
import { ProfitLine } from "@/components/position/ProfitLine";
import { WorthCard } from "@/components/position/WorthCard";
import { Bone } from "@/components/ui/Bone";
import segmentStyles from "@/components/ui/Segments.module.css";
import { BeforeWallet } from "@/components/wallet/BeforeWallet";

import cardStyles from "./PortfolioCard.module.css";
import styles from "./PortfolioView.module.css";

/** The portfolio page before the browser has started it. */
export function PortfolioSkeleton() {
  return <BeforeWallet remembered={<PortfolioBones />} none={<PortfolioWithoutWallet />} />;
}

function PortfolioBones() {
  return (
    <div className={styles.page} inert>
      <div className={styles.cards}>
        <WorthCard cash="loading" invested="loading" pooled="loading" total="loading" />
        <section className={cardStyles.card}>
          <div className={cardStyles.head}>
            <div>
              <h2 className={cardStyles.name}>Profit/Loss</h2>
              <p className={cardStyles.total}>
                <Bone width="6ch" />
              </p>
            </div>
          </div>
          <ProfitLine points={[]} />
        </section>
      </div>
      <div className={segmentStyles.segments}>
        <button type="button">Positions</button>
        <button type="button">Markets</button>
        <button type="button">History</button>
      </div>
      <PositionListSkeleton />
    </div>
  );
}
