"use client";

import { WalletIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./PortfolioView.module.css";

export function PortfolioWithoutWallet() {
  return (
    <div className={styles.page}>
      <div className={styles.frame}>
        <Placeholder
          icon={<WalletIcon size={28} aria-hidden />}
          text="Connect a wallet to view its portfolio"
          action={<Button onClick={openWalletDialog}>Connect a wallet</Button>}
        />
      </div>
    </div>
  );
}
