"use client";

import { XIcon } from "@phosphor-icons/react/ssr";
import { type PointerEvent, type ReactNode, useId, useLayoutEffect, useRef } from "react";

import styles from "./Dialog.module.css";

type Props = { title: string; onClose: () => void; children: ReactNode };

/** Open for as long as it is on the page. The browser keeps the focus inside and closes it with Escape. A
    child with `data-autofocus` has the focus at the start. */
export function Dialog({ title, onClose, children }: Props) {
  const element = useRef<HTMLDialogElement>(null);
  const startedOutside = useRef(false);
  const id = useId();

  /** The browser gives the focus back only if the dialog closes while it is still on the page. */
  useLayoutEffect(() => {
    const dialog = element.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog?.close();
  }, []);

  /** The padding and the backdrop belong to the same element, so only the place tells them apart. */
  function rememberStart({ clientX: x, clientY: y }: PointerEvent): void {
    const box = element.current?.getBoundingClientRect();
    startedOutside.current = !!box && (x < box.left || x > box.right || y < box.top || y > box.bottom);
  }

  return (
    <dialog
      ref={element}
      className={styles.dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={rememberStart}
      onClick={(event) => {
        if (event.target === element.current && startedOutside.current) onClose();
      }}
    >
      <div className={styles.top}>
        <h2 id={id}>{title}</h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <XIcon size={20} aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  );
}
