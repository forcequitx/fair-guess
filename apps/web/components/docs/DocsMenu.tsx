import type { Icon } from "@phosphor-icons/react";
import { BookOpenIcon, CubeIcon, StackIcon, SwapIcon, TerminalWindowIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { DOCS_TABS, docsTabAt } from "@/lib/docs-pages";

import styles from "./DocsMenu.module.css";

const ICONS: Record<string, Icon> = {
  "Getting started": BookOpenIcon,
  "Core concepts": StackIcon,
  Trading: SwapIcon,
  Build: TerminalWindowIcon,
  "Smart contract": CubeIcon,
};

/** The pages of the open part. A phone has no room for the tabs of the header here, so it lists all. */
export function DocsMenu({ path, isWhole = false }: { path: string; isWhole?: boolean }) {
  const open = docsTabAt(path);
  const groups = isWhole || !open ? DOCS_TABS.flatMap((tab) => tab.groups) : open.groups;
  return (
    <nav aria-label="Documentation">
      {groups.map(({ title, pages }) => {
        const Icon = ICONS[title] ?? BookOpenIcon;
        return (
          <div key={title} className={styles.group}>
            <p className={styles.title}>
              <Icon size={17} aria-hidden />
              {title}
            </p>
            <ul>
              {pages.map((page) => (
                <li key={page.path}>
                  <Link
                    href={page.path}
                    className={styles.link}
                    aria-current={page.path === path ? "page" : undefined}
                  >
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
