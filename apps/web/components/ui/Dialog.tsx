"use client";

import { XIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useId, useLayoutEffect, useRef } from "react";

import styles from "./Dialog.module.css";

type Props = { title: string; onClose: () => void; children: ReactNode };

/** Open for as long as it is on the page. The browser keeps the focus inside and closes it with Escape. */
export function Dialog({ title, onClose, children }: Props) {
  const element = useRef<HTMLDialogElement>(null);
  const id = useId();

  /** The browser gives the focus back only if the dialog closes while it is still on the page. */
  useLayoutEffect(() => {
    const dialog = element.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={element}
      className={styles.dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === element.current) onClose();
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
