"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { SEARCH_HINT, SearchBox } from "@/components/site/SearchBox";

const LIST = "/markets";

/** Finds markets by their question. On the list of markets it filters while the visitor types, and on
    any other page the Enter key opens the list. */
export function MarketSearch() {
  const pathname = usePathname();
  const parameters = useSearchParams();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const query = parameters.get("q") ?? "";
  const [text, setText] = useState(query);
  const [lastQuery, setLastQuery] = useState(query);
  const isOnList = pathname === LIST;

  /** A link to another category drops the search from the address, so the field empties too. The way back
      brings the search again. In any other case the visitor is typing, and the address follows the field. */
  if (query !== lastQuery) {
    setLastQuery(query);
    if (query === "" || text === "") setText(query);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      const isTyping = event.target instanceof HTMLElement && event.target.matches("input, select, textarea");
      if (event.key !== "/" || isTyping || !input.current?.offsetParent) return;
      event.preventDefault();
      input.current.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function addressFor(next: string): Route {
    const wanted = new URLSearchParams(isOnList ? parameters : undefined);
    if (next.trim()) wanted.set("q", next);
    else wanted.delete("q");
    return `${LIST}${wanted.size > 0 ? `?${wanted.toString()}` : ""}` as Route;
  }

  return (
    <SearchBox
      onSubmit={(event) => {
        event.preventDefault();
        if (!isOnList) router.push(addressFor(text));
      }}
    >
      <input
        ref={input}
        type="search"
        placeholder={SEARCH_HINT}
        aria-label={SEARCH_HINT}
        autoComplete="off"
        maxLength={60}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          if (isOnList) window.history.replaceState(null, "", addressFor(event.target.value));
        }}
      />
    </SearchBox>
  );
}
