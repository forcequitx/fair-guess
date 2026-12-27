import styles from "./Segments.module.css";

type Props<Option extends string> = {
  label: string;
  options: readonly { value: Option; text: string }[];
  chosen: Option;
  onChoose: (option: Option) => void;
};

/** A few views of the same thing in one box. The chosen one is filled. */
export function Segments<Option extends string>({ label, options, chosen, onChoose }: Props<Option>) {
  return (
    <div className={styles.segments} role="group" aria-label={label}>
      {options.map(({ value, text }) => (
        <button key={value} type="button" aria-pressed={value === chosen} onClick={() => onChoose(value)}>
          {text}
        </button>
      ))}
    </div>
  );
}
