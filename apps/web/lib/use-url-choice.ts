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
    const next = new URLSearchParams(parameters);
    if (option === options[0]) next.delete(name);
    else next.set(name, option);
    const query = next.toString();
    window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
  }

  return [current, choose];
}
