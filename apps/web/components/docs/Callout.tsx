import { InfoIcon, WarningIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

import styles from "./Callout.module.css";

/** A remark that stands out from the text around it. */
export function Callout({ isWarning = false, children }: { isWarning?: boolean; children: ReactNode }) {
  const Icon = isWarning ? WarningIcon : InfoIcon;
  return (
    <div className={`${styles.callout} ${isWarning ? styles.isWarning : ""}`}>
      <Icon size={20} aria-hidden />
      <p>{children}</p>
    </div>
  );
}
