"use client";

import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useId } from "react";

import { Menu } from "@/components/ui/Menu";

import styles from "./SelectChip.module.css";

type Props = {
  label: string;
  /** What is chosen now. */
  value: string;
  /** Whether that is another choice than the usual one. */
  isChanged: boolean;
  /** The choices of the `Menu`. */
  children?: ReactNode;
};

/** A small button beside the chips of a list, with its choices in a menu under it. */
export function SelectChip({ label, value, isChanged, children }: Props) {
  const id = useId();
  return (
    <div>
      <button
        type="button"
        className={`${styles.opener} ${isChanged ? styles.changed : ""}`}
        popoverTarget={id}
      >
        <span className={styles.label}>{label}</span>
        {value}
        <CaretDownIcon size={12} className={styles.caret} aria-hidden />
      </button>
      <Menu id={id} label={label}>
        {children}
      </Menu>
    </div>
  );
}
