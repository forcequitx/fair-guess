"use client";

import { usePathname, useSearchParams } from "next/navigation";

/** Keeps a choice, such as an open tab, in the address of the page. The first option is the default. */
export function useUrlChoice<Option extends string>(
  name: string,
  options: readonly [Option, ...Option[]],
): [Option, (option: Option) => void] {
  const pathname = usePathname();
  const parameters = useSearchParams();
  const current = options.find((option) => option === parameters.get(name)) ?? options[0];

  function choose(option: Option): void {
    /** The address can already hold a choice that this render does not know yet. */
    const next = new URLSearchParams(window.location.search);
    if (option === options[0]) next.delete(name);
    else next.set(name, option);
    const query = next.toString();
    window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
  }

  return [current, choose];
}
