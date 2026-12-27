import type { ReactNode } from "react";

import { SiteFrame } from "@/components/site/SiteFrame";

/** The pages to read. They need no wallet. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteFrame>{children}</SiteFrame>;
}
