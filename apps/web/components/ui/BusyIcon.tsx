import { CircleNotchIcon } from "@phosphor-icons/react/ssr";

import styles from "./BusyIcon.module.css";

/** Turns while work is going on. `label` is for a place where no text says so. */
export function BusyIcon({ size = 20, label }: { size?: number; label?: string }) {
  return (
    <CircleNotchIcon
      size={size}
      weight="bold"
      className={styles.turning}
      aria-label={label}
      aria-hidden={label === undefined}
    />
  );
}
