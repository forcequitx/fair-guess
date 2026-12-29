import { DOCS_PAGES } from "@/lib/docs-pages";
import { SITE } from "@/lib/site";

/** The day the text of the public pages last changed. */
const CHANGED = "2026-12-29";

/** The pages that search engines may list. */
export const PUBLIC_PAGES: readonly { path: string; title: string; changed: string }[] = [
  { path: "/", title: SITE.name, changed: CHANGED },
  { path: "/markets", title: "Markets", changed: CHANGED },
  { path: "/protect", title: "Bill protection", changed: CHANGED },
  { path: "/create", title: "Create a market", changed: CHANGED },
  ...DOCS_PAGES.map(({ path, title }) => ({ path, title, changed: CHANGED })),
  { path: "/terms", title: "Terms", changed: CHANGED },
  { path: "/privacy", title: "Privacy", changed: CHANGED },
];
