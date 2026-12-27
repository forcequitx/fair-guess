import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Article, type ArticlePart } from "@/components/docs/Article";
import { JsonLd } from "@/components/site/JsonLd";
import { docsPageAt } from "@/lib/docs-pages";
import { SITE } from "@/lib/site";

import styles from "./DocsPage.module.css";

const FIRST_PATH = "/docs";

type Props = { path: string; lead: string; parts: readonly ArticlePart[] };

/** One page of the documentation, with links to the pages before and after it. */
export function DocsPage({ path, lead, parts }: Props) {
  const { title, group, previous, next } = docsPageAt(path);
  const trail = [
    { name: SITE.name, path: "/" },
    { name: "Documentation", path: FIRST_PATH },
    { name: title, path },
  ];
  return (
    <>
      <JsonLd
        facts={{
          "@type": "BreadcrumbList",
          itemListElement: trail.map((step, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: step.name,
            item: new URL(step.path, SITE.url).href,
          })),
        }}
      />
      <Article group={group} title={title} lead={lead} parts={parts}>
        <nav className={styles.neighbours} aria-label="Previous and next page">
          {previous && (
            <Link href={previous.path} className={styles.neighbour}>
              <ArrowLeftIcon size={16} aria-hidden /> {previous.title}
            </Link>
          )}
          {next && (
            <Link href={next.path} className={`${styles.neighbour} ${styles.next}`}>
              {next.title} <ArrowRightIcon size={16} aria-hidden />
            </Link>
          )}
        </nav>
      </Article>
    </>
  );
}
