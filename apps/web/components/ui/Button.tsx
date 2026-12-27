import type { ComponentProps, ReactNode } from "react";

import { BusyIcon } from "@/components/ui/BusyIcon";

import styles from "./Button.module.css";

type Props = Omit<ComponentProps<"button">, "className"> & {
  variant?: "primary" | "secondary" | "quiet";
  icon?: ReactNode;
  isWide?: boolean;
  /** For the one action that a page or a panel is about. */
  isLarge?: boolean;
  /** Shows that work is going on and blocks another click. */
  isBusy?: boolean;
};

export function Button({
  variant = "primary",
  icon,
  isWide = false,
  isLarge = false,
  isBusy = false,
  children,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || isBusy}
      aria-busy={isBusy}
      className={[
        styles.button,
        styles[variant],
        isWide ? styles.wide : "",
        isLarge ? styles.large : "",
      ].join(" ")}
    >
      {isBusy ? <BusyIcon /> : icon}
      {children}
    </button>
  );
}
