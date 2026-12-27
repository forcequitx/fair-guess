"use client";

import { useSyncExternalStore } from "react";

import type { Store } from "@/lib/store";

/** The server never writes to a store, so its HTML has the value from the start. */
export function useStore<Value>(store: Store<Value>): Value {
  return useSyncExternalStore(store.subscribe, store.read, store.read);
}
