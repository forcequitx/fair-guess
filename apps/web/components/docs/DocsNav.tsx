"use client";

import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { usePathname } from "next/navigation";

import { DocsMenu } from "@/components/docs/DocsMenu";
import { DOCS_PAGES } from "@/lib/docs-pages";

import styles from "./DocsNav.module.css";

/** The menu of the documentation: a column on the left, or a fold on a small screen. */
export function DocsNav() {
  const pathname = usePathname();
  return (
    <>
      {/** The key closes the fold when another page opens. */}
      <details key={pathname} className={styles.fold}>
        <summary className={styles.summary}>
          <span>{DOCS_PAGES.find(({ path }) => path === pathname)?.title ?? "Documentation"}</span>
          <CaretDownIcon size={18} className={styles.caret} aria-hidden />
        </summary>
        <div className={styles.menu}>
          <DocsMenu path={pathname} isWhole />
        </div>
      </details>
      <div className={`slim-scroll ${styles.column}`}>
        <DocsMenu path={pathname} />
      </div>
    </>
  );
}
