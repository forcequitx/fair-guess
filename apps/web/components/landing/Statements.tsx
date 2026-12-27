import type { Route } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";

import styles from "./Statements.module.css";

export type Statement = {
  /** The words before, under and after the marker. */
  text: readonly [before: string, marked: string, after: string];
  href: Route;
  link: string;
};

/** One sentence at a time on a held screen. Its words get sharp one after another, and a marker runs over
    the most important ones. */
export function Statements({ statements }: { statements: readonly Statement[] }) {
  return (
    <section
      className={styles.section}
      aria-label="Money and results"
      style={{ "--count": statements.length } as CSSProperties}
    >
      <div className={styles.held}>
        {statements.map(({ text: [before, marked, after], href, link }, i) => {
          const words = [
            ...before.split(" ").map((word) => ({ word, isMarked: false })),
            { word: marked, isMarked: true },
            ...after.split(" ").map((word) => ({ word, isMarked: false })),
          ];
          return (
            <div key={href} className={styles.statement} style={{ "--order": i } as CSSProperties}>
              <p>
                {words.map(({ word, isMarked }, k) => (
                  <span key={k} style={{ "--place": k / words.length } as CSSProperties}>
                    {isMarked ? <mark data-text={word}>{word}</mark> : word}{" "}
                  </span>
                ))}
              </p>
              <Link href={href}>{link}</Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
