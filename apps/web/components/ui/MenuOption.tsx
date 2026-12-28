import { CheckIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

import styles from "./MenuOption.module.css";

type Props = {
  picture?: ReactNode;
  text: string;
  /** Stands at the end of the line, such as a price. A chosen option without one gets a tick there. */
  note?: string | undefined;
  isChosen: boolean;
  onClick: () => void;
};

/** One choice in the menu of a `SelectRow`. */
export function MenuOption({ picture, text, note, isChosen, onClick }: Props) {
  return (
    <button type="button" className={styles.option} aria-pressed={isChosen} data-closes onClick={onClick}>
      {picture}
      {text}
      <span className={styles.end}>{note ?? (isChosen && <CheckIcon size={16} aria-hidden />)}</span>
    </button>
  );
}
