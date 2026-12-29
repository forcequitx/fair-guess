"use client";

import { type MouseEvent, type ReactNode, useRef } from "react";

import { closeOnLeave } from "@/lib/close-on-leave";

import styles from "./Menu.module.css";

type Props = {
  /** The button that opens the menu names this ID as its `popoverTarget`. */
  id: string;
  label: string;
  /** The choices. A button inside an element with `data-closes` also closes the menu. */
  children: ReactNode;
};

/** Choices in a box under the button before it. The browser closes the box with Escape and with a click
    outside, and gives the focus back to the button. */
export function Menu({ id, label, children }: Props) {
  const menu = useRef<HTMLDivElement>(null);

  function closeAfterChoice({ target }: MouseEvent): void {
    if (target instanceof Element && target.closest("button")?.closest("[data-closes]")) {
      menu.current?.hidePopover();
    }
  }

  return (
    <div
      ref={menu}
      id={id}
      popover="auto"
      role="group"
      aria-label={label}
      className={styles.menu}
      onClick={closeAfterChoice}
      onBlur={closeOnLeave}
    >
      {children}
    </div>
  );
}
