import styles from "./Tabs.module.css";

type Props<Option extends string> = {
  label: string;
  options: readonly { value: Option; text: string }[];
  chosen: Option;
  onChoose: (option: Option) => void;
};

/** A few options in a row. A line stands under the chosen one. */
export function Tabs<Option extends string>({ label, options, chosen, onChoose }: Props<Option>) {
  return (
    <div className={styles.tabs} role="group" aria-label={label}>
      {options.map(({ value, text }) => (
        <button
          key={value}
          type="button"
          className={styles.tab}
          aria-pressed={value === chosen}
          onClick={() => onChoose(value)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
