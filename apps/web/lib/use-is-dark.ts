"use client";

import { useSyncExternalStore } from "react";

import { store } from "@/lib/browser-storage";
import { THEME_STORAGE_NAME } from "@/lib/theme";

const listeners = new Set<() => void>();

const isDark = () => document.documentElement.dataset.theme === "dark";

function listen(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function switchTheme(): void {
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  store(THEME_STORAGE_NAME, next);
  for (const listener of listeners) listener();
}

/** Light until the page runs in the browser, because the server does not know the theme. */
export function useIsDark(): boolean {
  return useSyncExternalStore(listen, isDark, () => false);
}
