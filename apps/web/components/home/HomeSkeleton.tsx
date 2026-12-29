import { FeaturedSkeleton } from "@/components/home/FeaturedSkeleton";
import { MarketGridSkeleton } from "@/components/home/MarketGridSkeleton";
import { Promotions } from "@/components/home/Promotions";
import { SearchBox } from "@/components/site/SearchBox";
import chipStyles from "@/components/ui/Chip.module.css";
import { SelectChip } from "@/components/ui/SelectChip";
import { END_TIME_TEXT, LIST_STATE_TEXT, LIST_STATES, SORT_TEXT } from "@/lib/market-list";

import styles from "./HomeView.module.css";
import menuStyles from "./ListMenus.module.css";

/** The first HTML of the markets page. It has the words of the page, and the shape of its markets. */
export function HomeSkeleton() {
  return (
    <>
      <div className={`${styles.top} ${styles.hasFeatured}`}>
        <FeaturedSkeleton />
        <Promotions isBeside />
      </div>
      <section>
        <div className={styles.head}>
          <h1>All markets</h1>
          <div className={`${styles.chips} ${styles.states}`} inert>
            {LIST_STATES.map((option, i) => (
              <button key={option} type="button" className={chipStyles.chip} aria-pressed={i === 0}>
                {LIST_STATE_TEXT[option]}
              </button>
            ))}
          </div>
          <div className={menuStyles.menus} inert>
            <SelectChip label="Ends" value={END_TIME_TEXT.any} isChanged={false} />
            <SelectChip label="Sort" value={SORT_TEXT.featured} isChanged={false} />
          </div>
          <div className={styles.search}>
            <SearchBox />
          </div>
        </div>
        <MarketGridSkeleton />
      </section>
    </>
  );
}
