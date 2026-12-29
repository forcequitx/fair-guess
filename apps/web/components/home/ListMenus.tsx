import { MenuOption } from "@/components/ui/MenuOption";
import { SelectChip } from "@/components/ui/SelectChip";
import { END_TIME_TEXT, END_TIMES, type EndTime, type Sort, SORT_TEXT, SORTS } from "@/lib/market-list";

import styles from "./ListMenus.module.css";

type Props = {
  endTime: EndTime;
  onEndTime: (time: EndTime) => void;
  sort: Sort;
  onSort: (sort: Sort) => void;
};

/** Which open markets are listed, by the end of their trading, and in which order. */
export function ListMenus({ endTime, onEndTime, sort, onSort }: Props) {
  return (
    <div className={styles.menus}>
      <SelectChip label="Ends" value={END_TIME_TEXT[endTime]} isChanged={endTime !== END_TIMES[0]}>
        {END_TIMES.map((option) => (
          <MenuOption
            key={option}
            text={END_TIME_TEXT[option]}
            isChosen={option === endTime}
            onClick={() => onEndTime(option)}
          />
        ))}
      </SelectChip>
      <SelectChip label="Sort" value={SORT_TEXT[sort]} isChanged={sort !== SORTS[0]}>
        {SORTS.map((option) => (
          <MenuOption
            key={option}
            text={SORT_TEXT[option]}
            isChosen={option === sort}
            onClick={() => onSort(option)}
          />
        ))}
      </SelectChip>
    </div>
  );
}
