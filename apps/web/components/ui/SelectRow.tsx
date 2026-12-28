"use client";

import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { type MouseEvent, type ReactNode, useId, useRef } from "react";

import styles from "./SelectRow.module.css";

type Props = {
  label: string;
  /** What is chosen now. */
  value: ReactNode;
  /** The choices. A button inside an element with `data-closes` also closes the menu. */
  children: ReactNode;
};

/** One line of a form with its choices in a menu under it. The browser closes the menu with Escape and
    with a click outside, and gives the focus back to the line. */
export function SelectRow({ label, value, children }: Props) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);

  function closeAfterChoice({ target }: MouseEvent): void {
    if (target instanceof Element && target.closest("button")?.closest("[data-closes]")) {
      menu.current?.hidePopover();
    }
  }

  return (
    <div className={styles.row}>
      <button type="button" className={styles.opener} popoverTarget={id}>
        <span className={styles.label}>{label}</span>
        <span className={styles.value}>
          {value}
          <CaretDownIcon size={13} className={styles.caret} aria-hidden />
        </span>
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="group"
        aria-label={label}
        className={styles.menu}
        onClick={closeAfterChoice}
      >
        {children}
      </div>
    </div>
  );
}
