import { CheckCircleIcon, InfoIcon, WarningCircleIcon, WarningIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

import styles from "./Notice.module.css";

const ICONS = { info: InfoIcon, good: CheckCircleIcon, warning: WarningIcon, bad: WarningCircleIcon };

type Props = {
  tone?: keyof typeof ICONS;
  /** Set this when the notice appears after an action, so that a screen reader says it. */
  isLive?: boolean;
  children: ReactNode;
};

export function Notice({ tone = "info", isLive = false, children }: Props) {
  const Icon = ICONS[tone];
  return (
    <div className={`${styles.notice} ${styles[tone]}`} role={isLive ? "status" : undefined}>
      <Icon size={20} aria-hidden />
      <div className={styles.text}>{children}</div>
    </div>
  );
}
