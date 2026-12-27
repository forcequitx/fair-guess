import type { ReactNode } from "react";

import { Contents } from "@/components/docs/Contents";
import { CopyPage } from "@/components/docs/CopyPage";
import { Prose } from "@/components/docs/Prose";

import styles from "./Article.module.css";

type Part = {
  /** The name of the part in the address, such as "refunds" in /docs/results#refunds. */
  id: string;
  title: string;
  content?: ReactNode;
};
export type ArticlePart = Part & { parts?: readonly Part[] };

type Props = {
  /** The part of the documentation that the page belongs to. */
  group?: string;
  title: string;
  lead: string;
  parts: readonly ArticlePart[];
  /** What follows the article in the same column. */
  children?: ReactNode;
};

/** A page to read. Wide screens list its parts on the right. */
export function Article({ group, title, lead, parts, children }: Props) {
  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <article>
          <header className={styles.head}>
            {group && <p className={styles.group}>{group}</p>}
            <div className={styles.top}>
              <h1>{title}</h1>
              {group && <CopyPage />}
            </div>
            <p className={styles.lead}>{lead}</p>
          </header>
          {parts.map((part) => (
            <section key={part.id} className={styles.part}>
              <h2 id={part.id} className={styles.title}>
                <a href={`#${part.id}`}>{part.title}</a>
              </h2>
              {part.content && <Prose>{part.content}</Prose>}
              {part.parts?.map((inner) => (
                <section key={inner.id} className={styles.inner}>
                  <h3 id={inner.id} className={styles.title}>
                    <a href={`#${inner.id}`}>{inner.title}</a>
                  </h3>
                  <Prose>{inner.content}</Prose>
                </section>
              ))}
            </section>
          ))}
        </article>
        {children}
      </div>
      <div className={styles.contents}>
        <Contents
          entries={parts.flatMap(({ id, title: name, parts: inner = [] }) => [
            { id, title: name, isInner: false },
            ...inner.map((entry) => ({ id: entry.id, title: entry.title, isInner: true })),
          ])}
        />
      </div>
    </div>
  );
}
