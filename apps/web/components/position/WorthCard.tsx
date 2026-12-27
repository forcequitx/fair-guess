"use client";

import { DownloadSimpleIcon, ListMagnifyingGlassIcon } from "@phosphor-icons/react/ssr";

import { Bone } from "@/components/ui/Bone";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { formatMoney } from "@/lib/format";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./PortfolioCard.module.css";

/** Everything in the wallet, and the part of it that is free to trade. `null` while it loads. */
export function WorthCard({ cash, invested }: { cash: number | null; invested: number | null }) {
  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.name}>Portfolio</h2>
          <p className={styles.total}>
            {cash === null || invested === null ? <Bone width="6ch" /> : formatMoney(cash + invested)}
          </p>
          <p className={styles.note}>
            {invested === null ? <Bone width="6ch" /> : formatMoney(invested)} in positions
          </p>
        </div>
        <div className={styles.free}>
          <p className={styles.note}>Available to trade</p>
          <p className={styles.amount}>{cash === null ? <Bone width="6ch" /> : formatMoney(cash)}</p>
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
