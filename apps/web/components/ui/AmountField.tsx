"use client";

import { useId } from "react";

import styles from "./AmountField.module.css";

type Props = {
  label: string;
  /** Stands under the label, such as a balance. */
  note?: string | undefined;
  sign?: string;
  value: string;
  onChange: (value: string) => void;
  problem?: string | null;
};

/** One large number on the right of its label. */
export function AmountField({ label, note, sign, value, onChange, problem }: Props) {
  const id = useId();
  return (
    <div>
      <div className={styles.row}>
        <label htmlFor={id} className={styles.label}>
          {label}
          {note && <span className={styles.note}>{note}</span>}
        </label>
        <span className={`${styles.number} ${value === "" ? styles.isEmpty : ""}`}>
          {sign && <span aria-hidden>{sign}</span>}
          <input
            id={id}
            className={styles.input}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            maxLength={16}
            /** The sign stays beside the first digit because the field is as wide as its text. */
            style={{ width: `${Math.max(1, value.length) + 0.2}ch` }}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={Boolean(problem)}
            aria-describedby={problem ? `${id}-problem` : undefined}
          />
        </span>
      </div>
      {problem && (
        <p id={`${id}-problem`} className={styles.problem} role="status">
          {problem}
        </p>
      )}
    </div>
  );
}
