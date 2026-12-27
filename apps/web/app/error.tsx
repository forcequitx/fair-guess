"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/ssr";

import { ProblemPage } from "@/components/site/ProblemPage";
import { SiteFrame } from "@/components/site/SiteFrame";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <SiteFrame>
      <ProblemPage
        icon={<WarningCircleIcon size={24} aria-hidden />}
        title="Something went wrong"
        text="This page stopped working. Funds are held by the contract and are not affected."
        action={<Button onClick={retry}>Try again</Button>}
      />
    </SiteFrame>
  );
}
