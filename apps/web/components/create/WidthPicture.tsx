import styles from "./WidthPicture.module.css";

const COLUMNS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

/** How many columns the usual forecast needs from its middle to where it gets low. */
const USUAL_REACH = 1.7;
const LOWEST_COLUMN = 8;

/** Whole percents, because the server and the browser can differ in the last digits of `Math.exp`. */
function heightOf(column: number, factor: number): number {
  const height = 100 * Math.exp(-((column / (USUAL_REACH * factor)) ** 2) / 2);
  return Math.max(LOWEST_COLUMN, Math.round(height));
}

/** A small drawing of a narrow, usual or wide forecast. */
export function WidthPicture({ factor }: { factor: number }) {
  return (
    <span className={styles.picture} aria-hidden>
      {COLUMNS.map((column) => (
        <span key={column} style={{ height: `${heightOf(column, factor)}%` }} />
      ))}
    </span>
  );
}
