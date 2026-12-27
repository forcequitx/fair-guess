"use client";

import { usePathname } from "next/navigation";

import { HeaderTabs } from "@/components/site/HeaderTabs";
import { DOCS_TABS, docsTabAt } from "@/lib/docs-pages";

const TABS = DOCS_TABS.flatMap(({ title, groups }) => {
  const first = groups[0]?.pages[0];
  return first ? [{ href: first.path, text: title }] : [];
});

/** The parts of the documentation, in the second row of the header. */
export function DocsTabs() {
  const open = docsTabAt(usePathname());
  const current = TABS.find(({ text }) => text === open?.title)?.href ?? null;
  return <HeaderTabs label="Parts of the documentation" tabs={TABS} current={current} />;
}
