"use client";

import { useState } from "react";

import { toNumber } from "@fair-guess/kit/units";

import { Button } from "@/components/ui/Button";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Facts } from "@/components/ui/Facts";
import { Notice } from "@/components/ui/Notice";
import { accountUrl } from "@/lib/explorer";
import { formatMoney, formatNumber, shortAddress } from "@/lib/format";
import { SWAP_XLM } from "@/lib/stellar/config";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { getMoreTestMoney } from "@/lib/stellar/test-money";
import { useTestMoney } from "@/lib/stellar/use-test-money";
import { deleteTestWallet, disconnect, type Wallet } from "@/lib/stellar/wallet";
import { closeWalletDialog } from "@/lib/wallet-dialog";

import styles from "./WalletDialog.module.css";

type Connected = Extract<Wallet, { status: "connected" }>;

export function AccountPanel({ wallet }: { wallet: Connected }) {
  const { kind, name, address } = wallet;
  const { value: balances, hasFailed } = useOwnBalances();
  const money = useTestMoney(address);
  const isBusy = money?.isBusy ?? false;
  const [isDeleting, setIsDeleting] = useState(false);
  const unknown = hasFailed ? "Not available" : "Loading…";

  function leave(action: () => void): void {
    closeWalletDialog();
    action();
  }

  return (
    <div className={styles.stack}>
      <div className={styles.balance}>
        <span className={styles.muted}>Available balance</span>
        <span className={styles.amount}>{balances ? formatMoney(balances.usdc ?? 0n) : unknown}</span>
        <span className={styles.muted}>Test USDC</span>
      </div>
      <Facts
        facts={[
          { name: "Test XLM", value: balances ? formatNumber(toNumber(balances.xlm ?? 0n), 2) : unknown },
          { name: "Wallet", value: name },
          {
            name: "Address",
            value: <ExternalLink href={accountUrl(address)}>{shortAddress(address)}</ExternalLink>,
          },
        ]}
      />
      {money?.problem && (
        <Notice tone="bad" isLive>
          <p>{money.problem}</p>
        </Notice>
      )}
      {money?.step === "done" && (
        <Notice tone="good" isLive>
          <p>Test USDC received.</p>
        </Notice>
      )}
      <Button isWide isBusy={isBusy} onClick={() => void getMoreTestMoney(address)}>
        {isBusy ? "Adding test USDC…" : `Swap ${SWAP_XLM} test XLM for test USDC`}
      </Button>
      <Button variant="secondary" isWide disabled={isBusy} onClick={() => leave(disconnect)}>
        Disconnect
      </Button>
      {kind === "test" && !isDeleting && (
        <Button variant="quiet" isWide disabled={isBusy} onClick={() => setIsDeleting(true)}>
          Delete test wallet
        </Button>
      )}
      {isDeleting && (
        <>
          <Notice tone="warning" isLive>
            <p>
              Deletion is permanent. The test money and open positions of this wallet cannot be recovered.
            </p>
          </Notice>
          <Button variant="secondary" isWide onClick={() => leave(deleteTestWallet)}>
            Delete permanently
          </Button>
        </>
      )}
    </div>
  );
}
