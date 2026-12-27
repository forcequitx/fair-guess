import { ChartLineIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { ProblemPage } from "@/components/site/ProblemPage";
import { SiteFrame } from "@/components/site/SiteFrame";
import { ButtonLink } from "@/components/ui/ButtonLink";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return (
    <SiteFrame>
      <ProblemPage
        icon={<ChartLineIcon size={24} aria-hidden />}
        title="Page not found"
        text="This address does not exist"
        action={<ButtonLink href="/markets">View markets</ButtonLink>}
      />
    </SiteFrame>
  );
}
