"use client";

import { DownloadSimpleIcon, ListMagnifyingGlassIcon } from "@phosphor-icons/react/ssr";

import { AmountText } from "@/components/position/AmountText";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { formatMoney } from "@/lib/format";
import type { OwnWorth } from "@/lib/stellar/use-own-worth";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./PortfolioCard.module.css";

/** Everything the wallet has, and the part of it that is free to trade. */
export function WorthCard({ cash, invested, pooled, total }: OwnWorth) {
  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.name}>Portfolio</h2>
          <p className={styles.total}>
            <AmountText amount={total} />
          </p>
          <p className={styles.note}>
            <AmountText amount={invested} /> in positions
            {typeof pooled === "number" && pooled > 0 && ` · ${formatMoney(pooled)} in pools`}
          </p>
        </div>
        <div className={styles.free}>
          <p className={styles.note}>Available to trade</p>
          <p className={styles.amount}>
            <AmountText amount={cash} />
          </p>
        </div>
      </div>
      <div className={styles.buttons}>
        <Button icon={<DownloadSimpleIcon size={18} aria-hidden />} onClick={openWalletDialog}>
          Add funds
        </Button>
        <ButtonLink href="/markets" variant="secondary">
          <ListMagnifyingGlassIcon size={18} aria-hidden />
          View markets
        </ButtonLink>
      </div>
    </section>
  );
}
