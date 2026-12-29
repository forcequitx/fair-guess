import type { ReactNode } from "react";

import { DocsNav } from "@/components/docs/DocsNav";
import { DocsSearch } from "@/components/docs/DocsSearch";
import { DocsTabs } from "@/components/docs/DocsTabs";
import { SiteFrame } from "@/components/site/SiteFrame";

import styles from "./layout.module.css";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <SiteFrame search={<DocsSearch />} tabs={<DocsTabs />}>
      <div className={styles.docs}>
        <div>
          <div className={styles.search}>
            <DocsSearch />
          </div>
          <DocsNav />
        </div>
        <div className={styles.page}>{children}</div>
      </div>
    </SiteFrame>
  );
}
