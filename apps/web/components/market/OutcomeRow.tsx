import { CheckCircleIcon, CheckIcon } from "@phosphor-icons/react/ssr";

import { formatChance } from "@/lib/format";

import styles from "./OutcomeRow.module.css";

type Props = {
  name: string;
  note: string;
  chance: number;
  /** The chance beside that of the likeliest range, from 0 to 1. */
  share: number;
  /** The range is a part of the choice in the ticket. */
  isChosen: boolean;
  isWinner: boolean;
  /** `null` once trading has stopped. */
  onPick: (() => void) | null;
};

/** One range with its chance, and a button that adds it to the choice or takes it out. */
export function OutcomeRow({ name, note, chance, share, isChosen, isWinner, onPick }: Props) {
  return (
    <div className={`${styles.row} ${isChosen ? styles.isChosen : ""}`}>
      <div>
        <p className={styles.name}>{name}</p>
        <p className={styles.note}>{note}</p>
      </div>
      <div className={styles.chance}>
        <span className={styles.bar} aria-hidden>
          <span style={{ width: `${100 * share}%` }} />
        </span>
        <b>{formatChance(chance)}</b>
      </div>
      {onPick && (
        <button
          type="button"
          className={styles.pick}
          aria-pressed={isChosen}
          aria-label={`Pick ${name}`}
          onClick={onPick}
        >
          {isChosen && <CheckIcon size={15} weight="bold" aria-hidden />}
          {isChosen ? "Picked" : "Pick"}
        </button>
      )}
      {isWinner && (
        <p className={styles.winner}>
          <CheckCircleIcon size={20} weight="fill" aria-hidden />
          Result
        </p>
      )}
    </div>
  );
}
