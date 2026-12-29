"use client";

import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useId } from "react";

import { Menu } from "@/components/ui/Menu";

import styles from "./SelectRow.module.css";

type Props = {
  label: string;
  /** What is chosen now. */
  value: ReactNode;
  /** The choices of the `Menu`. */
  children: ReactNode;
};

/** One line of a form with its choices in a menu under it. */
export function SelectRow({ label, value, children }: Props) {
  const id = useId();
  return (
    <div className={styles.row}>
      <button type="button" className={styles.opener} popoverTarget={id}>
        <span className={styles.label}>{label}</span>
        <span className={styles.value}>
          {value}
          <CaretDownIcon size={13} className={styles.caret} aria-hidden />
        </span>
      </button>
      <Menu id={id} label={label}>
        {children}
      </Menu>
    </div>
  );
}
