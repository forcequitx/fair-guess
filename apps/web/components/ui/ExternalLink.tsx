import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";

import styles from "./ExternalLink.module.css";

/** Opens another site in a new tab. */
export function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a className={styles.link} href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowSquareOutIcon size={16} aria-label="(opens in a new tab)" />
    </a>
  );
}
