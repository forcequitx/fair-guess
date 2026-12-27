"use client";

import { ArrowSquareOutIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";

import { Placeholder } from "@/components/ui/Placeholder";
import { WalletListSkeleton } from "@/components/wallet/WalletListSkeleton";
import type { WalletOption } from "@/lib/stellar/wallet-kit";

import styles from "./WalletDialog.module.css";

type Props = {
  /** The wallet that is asking its owner right now. */
  asked: WalletOption | null;
  /** The test wallet is being opened instead. */
  isPaused: boolean;
  onChoose: (wallet: WalletOption) => void;
};

/** Every wallet of Stellar Wallets Kit. One that has to be installed first links to its own site. */
export function WalletList({ asked, isPaused, onChoose }: Props) {
  const [wallets, setWallets] = useState<WalletOption[] | "failed" | null>(null);

  useEffect(() => {
    let isOpen = true;
    /** The wallets come with a lot of code, which loads only when someone wants to see them. */
    import("@/lib/stellar/wallet-kit")
      .then(({ listWallets }) => listWallets())
      .then(
        (list) => isOpen && setWallets(list),
        () => isOpen && setWallets("failed"),
      );
    return () => {
      isOpen = false;
    };
  }, []);

  if (!wallets) return <WalletListSkeleton />;
  if (wallets === "failed") {
    return (
      <div className={styles.wallets}>
        <Placeholder
          icon={<WarningCircleIcon size={28} aria-hidden />}
          text="The wallets could not be loaded"
        />
      </div>
    );
  }
  return (
    <ul className={`slim-scroll ${styles.wallets}`}>
      {wallets.map((wallet) => {
        const { id, name, icon, url, access } = wallet;
        const isAsked = asked?.id === id;
        const isInstalled = access === "installed";
        /** The icons come from other sites and have one small size, so nothing is left to optimise. */
        /* eslint-disable-next-line @next/next/no-img-element */
        const picture = <img src={icon} alt="" width={34} height={34} loading="lazy" />;
        return (
          <li key={id}>
            {access === "missing" ? (
              <a href={url} target="_blank" rel="noreferrer" className={styles.wallet}>
                {picture}
                <span>{name}</span>
                <span>
                  Install <ArrowSquareOutIcon size={14} aria-hidden />
                </span>
              </a>
            ) : (
              <button
                type="button"
                className={styles.wallet}
                /** Some websites send no answer when their window is closed, so they can be asked again. */
                disabled={isPaused || (isAsked && isInstalled)}
                onClick={() => onChoose(wallet)}
              >
                {picture}
                <span>{name}</span>
                <span className={isInstalled ? styles.isInstalled : ""}>
                  {isAsked ? "Waiting for approval…" : isInstalled ? "Installed" : "No install needed"}
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
