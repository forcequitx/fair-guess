import { MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import type { ComponentProps, ReactNode } from "react";

import styles from "./SearchBox.module.css";

/** Stands in the field while it is empty, and in its place until it is ready. */
export const SEARCH_HINT = "Search markets";

type Props = {
  onSubmit?: ComponentProps<"form">["onSubmit"];
  /** The field itself. */
  children?: ReactNode;
};

/** The frame of the search field. Without `children` it holds the place until the field is ready. */
export function SearchBox({ onSubmit, children }: Props) {
  return (
    <form role="search" className={styles.box} onSubmit={onSubmit} inert={!children}>
      <MagnifyingGlassIcon size={18} aria-hidden />
      {children ?? <span className={styles.hint}>{SEARCH_HINT}</span>}
      <kbd className={styles.key} aria-hidden>
        /
      </kbd>
    </form>
  );
}
