import { ForecastPreview } from "@/components/chart/ForecastPreview";
import { AssetIcon } from "@/components/market/AssetIcon";
import type { BillMarket, BillRow } from "@/lib/bill-form";
import { formatWholeMoney } from "@/lib/format";
import { formatEdge, unitOf } from "@/lib/market-text";

import styles from "./BillCostCard.module.css";

/** What the bill costs if the rate ends at one place of the forecast. */
export function BillCostCard({ market, row }: { market: BillMarket; row: BillRow }) {
  const { source, chances } = market;
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <AssetIcon source={source} />
        <h3>
          At {formatEdge(source, row.rate)} {unitOf(source)}
        </h3>
      </div>
      <ForecastPreview chances={chances} span={{ first: row.range, last: row.range }} />
      <p className={styles.cost}>
        <span>With protection</span>
        <b>{formatWholeMoney(row.with)}</b>
      </p>
      <p className={styles.without}>
        <span>Without protection</span>
        <span>{formatWholeMoney(row.without)}</span>
      </p>
    </article>
  );
}
