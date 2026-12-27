import { InfoIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";

import { BottomBar } from "@/components/site/BottomBar";
import { CategoryTabs } from "@/components/site/CategoryTabs";
import { Footer } from "@/components/site/Footer";
import { Logo } from "@/components/site/Logo";
import { MarketSearch } from "@/components/site/MarketSearch";
import { SearchBox } from "@/components/site/SearchBox";
import { ThemeButton } from "@/components/site/ThemeButton";

import { ButtonLink } from "@/components/ui/ButtonLink";

import styles from "./SiteFrame.module.css";

type Props = {
  /** Stands on the right of the header. Pages that use no wallet leave it out. */
  action?: ReactNode;
  /** The documentation searches its own pages and has its own tabs. */
  search?: ReactNode;
  tabs?: ReactNode;
  children: ReactNode;
};

/** The header and footer around every page. */
export function SiteFrame({ action, search, tabs = <CategoryTabs />, children }: Props) {
  return (
    <>
      <a href="#content" className={styles.skip}>
        Skip to the content
      </a>
      <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.bar}>
            <Logo />
            <span className={styles.network}>Testnet</span>
            <div className={styles.search}>
              {search ?? (
                <Suspense fallback={<SearchBox />}>
                  <MarketSearch />
                </Suspense>
              )}
            </div>
            <Link href="/docs/fair-guess-101" className={styles.link}>
              <InfoIcon size={18} weight="fill" className={styles.info} aria-hidden />
              How it works
            </Link>
            <div className={styles.actions}>
              {action ?? (
                <>
                  <ThemeButton />
                  <ButtonLink href="/markets">View markets</ButtonLink>
                </>
              )}
            </div>
          </div>
          {tabs}
        </div>
      </header>
      <main id="content" className={styles.main}>
        {children}
      </main>
      <Footer />
      <Suspense>
        <BottomBar />
      </Suspense>
    </>
  );
}
