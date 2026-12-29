"use client";

import Link from "next/link";

import { AmountText } from "@/components/position/AmountText";
import { ThemeButton } from "@/components/site/ThemeButton";
import { Bone } from "@/components/ui/Bone";
import { Button } from "@/components/ui/Button";
import { AccountMenu } from "@/components/wallet/AccountMenu";
import { BeforeWallet } from "@/components/wallet/BeforeWallet";
import { useOwnWorth } from "@/lib/stellar/use-own-worth";
import { useWallet } from "@/lib/stellar/wallet";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./AccountBar.module.css";

/** The right side of the header: what the connected wallet is worth and its menu, or a way to connect one. */
export function AccountBar() {
  const wallet = useWallet();
  const { cash, total } = useOwnWorth();

  const offer = (
    <>
      <ThemeButton />
      <Button onClick={openWalletDialog}>Connect</Button>
    </>
  );
  if (wallet.status === "disconnected") return offer;
  const amounts = [
    { name: "Portfolio", value: total },
    { name: "Cash", value: cash },
  ];
  const account = (
    <>
      {amounts.map(({ name, value }) => (
        <Link key={name} href="/positions" className={styles.amount}>
          <span>{name}</span>
          <b>
            <AmountText amount={value} width="7ch" />
          </b>
        </Link>
      ))}
      <span className={styles.add}>
        <Button onClick={openWalletDialog}>Add funds</Button>
      </span>
      {wallet.status === "connected" ? (
        <AccountMenu address={wallet.address} />
      ) : (
        <Bone width="40px" height="40px" isRound />
      )}
    </>
  );
  return wallet.status === "connected" ? account : <BeforeWallet remembered={account} none={offer} />;
}
