import { ChartLineIcon } from "@phosphor-icons/react/ssr";

import { ProblemPage } from "@/components/site/ProblemPage";
import { RefreshButton } from "@/components/ui/RefreshButton";

/** For a market address that is not known. The layout of the app already has the header and footer. */
export default function MarketNotFoundPage() {
  return (
    <ProblemPage
      icon={<ChartLineIcon size={24} aria-hidden />}
      title="Market not found"
      text="This market does not exist, or it was created a moment ago"
      action={<RefreshButton />}
    />
  );
}
