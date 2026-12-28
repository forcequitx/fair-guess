"use client";

import { type ComponentProps, useId } from "react";

import styles from "./TextField.module.css";

type Props = Omit<ComponentProps<"input">, "className" | "id" | "onChange" | "value"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  problem?: string | null;
};

export function TextField({ label, value, onChange, problem, ...rest }: Props) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.box}>
        <input
          {...rest}
          id={id}
          className={styles.input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(problem)}
          aria-describedby={problem ? `${id}-problem` : undefined}
        />
      </div>
      {problem && (
        <p id={`${id}-problem`} className={styles.problem} role="status">
          {problem}
        </p>
      )}
    </div>
  );
}
