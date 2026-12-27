import type { CSSProperties } from "react";

import styles from "./Slider.module.css";

type Props = {
  label: string;
  /** The value in words, beside the label. */
  text: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
};

export function Slider({ label, text, min, max, step, value, onChange }: Props) {
  const filled = (100 * (value - min)) / Math.max(1, max - min);
  return (
    <label className={styles.slider}>
      <span className={styles.words}>
        {label} <b>{text}</b>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={text}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--filled": `${filled}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
