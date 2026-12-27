import styles from "./Chip.module.css";

type Props = {
  onClick: () => void;
  /** Set for a chip that stays chosen, and leave out for one that only does something. */
  isChosen?: boolean;
  children: string;
};

/** A small button in a row of others, for a filter or a quick change to a form. */
export function Chip({ onClick, isChosen, children }: Props) {
  return (
    <button type="button" className={styles.chip} aria-pressed={isChosen} onClick={onClick}>
      {children}
    </button>
  );
}
