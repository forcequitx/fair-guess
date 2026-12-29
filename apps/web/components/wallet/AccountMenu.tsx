"use client";

import {
  ArrowSquareOutIcon,
  BriefcaseIcon,
  CheckIcon,
  CopyIcon,
  MoonIcon,
  WalletIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { type MouseEvent, useRef } from "react";

import { AccountPicture } from "@/components/wallet/AccountPicture";
import { closeOnLeave } from "@/lib/close-on-leave";
import { accountUrl } from "@/lib/explorer";
import { shortAddress } from "@/lib/format";
import { disconnect } from "@/lib/stellar/wallet";
import { useCopy } from "@/lib/use-copy";
import { switchTheme, useIsDark } from "@/lib/use-is-dark";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./AccountMenu.module.css";

const ID = "account-menu";

/** The picture of the account in the header, and the menu under it. The browser closes the menu with
    Escape and with a click outside. */
export function AccountMenu({ address }: { address: string }) {
  const isDark = useIsDark();
  const menu = useRef<HTMLDivElement>(null);
  const { isCopied, copy } = useCopy();

  function closeAfterChoice(event: MouseEvent): void {
    if (event.target instanceof Element && event.target.closest("[data-closes]")) menu.current?.hidePopover();
  }

  return (
    <>
      <button type="button" className={styles.opener} popoverTarget={ID} aria-label="Account menu">
        <AccountPicture address={address} />
      </button>
      <div
        ref={menu}
        id={ID}
        popover="auto"
        className={styles.menu}
        onClick={closeAfterChoice}
        onBlur={closeOnLeave}
      >
        <div className={styles.head}>
          <AccountPicture address={address} />
          <span>{shortAddress(address)}</span>
          <button
            type="button"
            className={styles.copy}
            aria-label={isCopied ? "Address copied" : "Copy the address"}
            onClick={() => copy(address)}
          >
            {isCopied ? <CheckIcon size={16} aria-hidden /> : <CopyIcon size={16} aria-hidden />}
          </button>
        </div>
        <div className={styles.group}>
          <Link href="/positions" className={styles.item} data-closes>
            <BriefcaseIcon size={18} weight="fill" className={styles.blue} aria-hidden />
            Portfolio
          </Link>
          <button type="button" className={styles.item} data-closes onClick={openWalletDialog}>
            <WalletIcon size={18} weight="fill" className={styles.green} aria-hidden />
            Wallet
          </button>
          <a href={accountUrl(address)} target="_blank" rel="noreferrer" className={styles.item} data-closes>
            <ArrowSquareOutIcon size={18} weight="bold" className={styles.orange} aria-hidden />
            View on Stellar Expert
          </a>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            className={styles.item}
            onClick={switchTheme}
          >
            <MoonIcon size={18} weight="fill" className={styles.pink} aria-hidden />
            Dark mode
            <span className={styles.switch} aria-hidden />
          </button>
        </div>
        <div className={styles.group}>
          <Link href="/docs/fair-guess-101" className={styles.quiet} data-closes>
            How it works
          </Link>
          <Link href="/docs/contract" className={styles.quiet} data-closes>
            The contract
          </Link>
          <Link href="/terms" className={styles.quiet} data-closes>
            Terms
          </Link>
          <button
            type="button"
            className={`${styles.quiet} ${styles.leave}`}
            data-closes
            onClick={disconnect}
          >
            Disconnect
          </button>
        </div>
      </div>
    </>
  );
}
