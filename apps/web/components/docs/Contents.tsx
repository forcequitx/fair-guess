"use client";

import { TextAlignLeftIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";

import styles from "./Contents.module.css";

/** A heading counts as being read once it is in the upper part of the window. */
const READ_FROM_TOP = 190;

type Entry = { id: string; title: string; isInner: boolean };

/** The headings of the open page. The one that is being read is marked. */
export function Contents({ entries }: { entries: readonly Entry[] }) {
  const [current, setCurrent] = useState(entries[0]?.id);

  useEffect(() => {
    let frame = 0;
    function find(): void {
      frame = 0;
      const passed = entries.filter(
        ({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < READ_FROM_TOP,
      );
      const isAtEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      setCurrent((isAtEnd ? entries : passed).at(-1)?.id ?? entries[0]?.id);
    }
    const plan = () => void (frame ||= requestAnimationFrame(find));
    plan();
    window.addEventListener("scroll", plan, { passive: true });
    return () => {
      window.removeEventListener("scroll", plan);
      cancelAnimationFrame(frame);
    };
  }, [entries]);

  return (
    <nav className={styles.contents} aria-label="On this page">
      <p className={styles.title}>
        <TextAlignLeftIcon size={16} aria-hidden />
        On this page
      </p>
      <ul>
        {entries.map(({ id, title, isInner }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className={isInner ? styles.isInner : ""}
              aria-current={id === current ? "location" : undefined}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
