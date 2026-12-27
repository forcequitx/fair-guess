"use client";

import Link from "next/link";

import { toNumber } from "@fair-guess/kit/units";

import { ThemeButton } from "@/components/site/ThemeButton";
import { Bone } from "@/components/ui/Bone";
import { Button } from "@/components/ui/Button";
import { AccountMenu } from "@/components/wallet/AccountMenu";
import { BeforeWallet } from "@/components/wallet/BeforeWallet";
import { formatMoney } from "@/lib/format";
import { worthOf } from "@/lib/position";
import { useOwnBalances, useOwnTrades } from "@/lib/stellar/own-account";
import { useWallet } from "@/lib/stellar/wallet";
import { useMarketTime } from "@/lib/use-known-markets";
import { openWalletDialog } from "@/lib/wallet-dialog";

import styles from "./AccountBar.module.css";

/** The right side of the header: what the connected wallet is worth and its menu, or a way to connect one. */
export function AccountBar() {
  const wallet = useWallet();
  const now = useMarketTime();
  const { value: balances } = useOwnBalances();
  const { value: own } = useOwnTrades();

  const offer = (
    <>
      <ThemeButton />
      <Button onClick={openWalletDialog}>Connect</Button>
    </>
  );
  if (wallet.status === "disconnected") return offer;
  const cash = balances ? toNumber(balances.usdc ?? 0n) : null;
  const invested = own ? own.positions.reduce((sum, each) => sum + worthOf(each, now), 0) : null;
  const amounts = [
    { name: "Portfolio", value: cash === null || invested === null ? null : cash + invested },
    { name: "Cash", value: cash },
  ];
  const account = (
    <>
      {amounts.map(({ name, value }) => (
        <Link key={name} href="/positions" className={styles.amount}>
          <span>{name}</span>
          <b>{value === null ? <Bone width="7ch" /> : formatMoney(value)}</b>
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
