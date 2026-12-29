"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { Dialog } from "@/components/ui/Dialog";
import { DOCS_PAGES, docsPageAt } from "@/lib/docs-pages";

import styles from "./DocsSearch.module.css";

/** Finds a page of the documentation. Ctrl K or Command K opens it. */
export function DocsSearch() {
  const router = useRouter();
  const opener = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const words = text.toLowerCase().split(/\s+/);
  const found = DOCS_PAGES.filter(({ title, description }) => {
    const all = `${title} ${description}`.toLowerCase();
    return words.every((word) => all.includes(word));
  });

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent): void {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      /** The header and the page have a search each, and only the one that is visible can open. */
      if (!opener.current?.offsetParent) return;
      event.preventDefault();
      setIsOpen(true);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function close(): void {
    setIsOpen(false);
    setText("");
    setAt(0);
  }

  function open(place: number): void {
    const page = found[place];
    if (!page) return;
    close();
    router.push(page.path);
  }

  function onKeyDown(event: KeyboardEvent): void {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === "Enter") open(at);
    if (!step || found.length === 0) return;
    event.preventDefault();
    const next = (at + step + found.length) % found.length;
    setAt(next);
    document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
      <button ref={opener} type="button" className={styles.opener} onClick={() => setIsOpen(true)}>
        <MagnifyingGlassIcon size={18} aria-hidden />
        <span>Search documentation</span>
        <kbd aria-hidden>Ctrl K</kbd>
      </button>
      {isOpen && (
        <Dialog title="Search documentation" onClose={close}>
          <input
            type="search"
            role="combobox"
            className={styles.input}
            placeholder="Fees, refunds, wallets"
            aria-label="Search documentation"
            aria-expanded
            aria-controls="docs-found"
            aria-activedescendant={found.length > 0 ? optionId(at) : undefined}
            autoComplete="off"
            data-autofocus
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setAt(0);
            }}
            onKeyDown={onKeyDown}
          />
          <div id="docs-found" role="listbox" aria-label="Pages" className={`slim-scroll ${styles.found}`}>
            {found.map(({ path, title }, i) => (
              <div
                key={path}
                id={optionId(i)}
                role="option"
                aria-selected={i === at}
                className={styles.page}
                onPointerMove={() => setAt(i)}
                onClick={() => open(i)}
              >
                <span>{title}</span>
                <small>{docsPageAt(path).group}</small>
              </div>
            ))}
            {found.length === 0 && (
              <p className={styles.nothing}>
                <MagnifyingGlassIcon size={28} aria-hidden />
                No page matches
              </p>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}

function optionId(place: number): string {
  return `docs-page-${place}`;
}
