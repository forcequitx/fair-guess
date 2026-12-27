import styles from "./Bone.module.css";

type Props = {
  /** About as wide as the text it stands for, in any CSS length. */
  width: string;
  /** Set for a thing with a size of its own. A word gets its height from the font around it. */
  height?: string;
  isRound?: boolean;
};

/** Stands for one word, number or picture that is still loading, inside the real layout around it. Two
    words beside each other go on separate lines where the real text would. */
export function Bone({ width, height, isRound = false }: Props) {
  const shape = height ? styles.block : styles.word;
  return (
    <span
      className={`${styles.bone} ${shape} ${isRound ? styles.round : ""}`}
      style={{ width, height }}
      aria-hidden
    />
  );
}
