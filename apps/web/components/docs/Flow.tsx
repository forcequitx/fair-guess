import type { Icon } from "@phosphor-icons/react";

import styles from "./Flow.module.css";

/** A diagram of steps from left to right, or from top to bottom on a phone. */
export function Flow({ steps }: { steps: readonly { icon: Icon; title: string; text: string }[] }) {
  return (
    <figure className={styles.figure}>
      <ol className={styles.steps}>
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className={styles.step}>
            <Icon size={26} weight="duotone" aria-hidden />
            <b>{title}</b> <span>{text}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
