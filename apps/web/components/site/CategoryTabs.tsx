"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { type HeaderTab, HeaderTabs } from "@/components/site/HeaderTabs";

const TABS: HeaderTab[] = [
  { href: "/markets", text: "All markets" },
  { href: "/markets?kind=currencies", text: "Currencies" },
  { href: "/markets?kind=crypto", text: "Crypto" },
  { href: "/markets?kind=events", text: "Events" },
  { href: "/protect", text: "Bill protection" },
  { href: "/create", text: "Create a market" },
];
const LABEL = "Categories";

function OpenTabs() {
  const pathname = usePathname();
  const kind = useSearchParams().get("kind");
  return <HeaderTabs label={LABEL} tabs={TABS} current={kind ? `${pathname}?kind=${kind}` : pathname} />;
}

/** The kinds of markets. The first HTML of a page does not know the open one yet, so none is marked. */
export function CategoryTabs() {
  return (
    <Suspense fallback={<HeaderTabs label={LABEL} tabs={TABS} current={null} />}>
      <OpenTabs />
    </Suspense>
  );
}
