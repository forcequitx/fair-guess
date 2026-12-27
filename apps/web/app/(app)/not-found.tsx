import { ChartLineIcon } from "@phosphor-icons/react/ssr";

import { ProblemPage } from "@/components/site/ProblemPage";
import { ButtonLink } from "@/components/ui/ButtonLink";

/** For a market address that cannot exist. The layout of the app already has the header and footer. */
export default function MarketNotFoundPage() {
  return (
    <ProblemPage
      icon={<ChartLineIcon size={24} aria-hidden />}
      title="Market not found"
      text="This market does not exist"
      action={<ButtonLink href="/markets">View markets</ButtonLink>}
    />
  );
}
