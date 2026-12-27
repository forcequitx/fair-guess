import type { ReactNode } from "react";

import { LiveConnection } from "@/components/site/LiveConnection";
import { SiteFrame } from "@/components/site/SiteFrame";
import { AccountBar } from "@/components/wallet/AccountBar";
import { OwnAccountProvider } from "@/components/wallet/OwnAccountProvider";
import { WalletDialog } from "@/components/wallet/WalletDialog";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <LiveConnection />
      <OwnAccountProvider>
        <SiteFrame action={<AccountBar />}>{children}</SiteFrame>
        <WalletDialog />
      </OwnAccountProvider>
    </>
  );
}
