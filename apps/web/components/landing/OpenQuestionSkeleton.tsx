import { Bone } from "@/components/ui/Bone";
import { Loading } from "@/components/ui/Loading";
import { LOADING_HEIGHTS } from "@/lib/loading-shape";

import styles from "./OpenQuestions.module.css";

/** The first card of the open markets while they are loading. */
export function OpenQuestionSkeleton() {
  return (
    <Loading what="the open markets">
      <div className={`${styles.card} ${styles.isLoading}`}>
        <span className={styles.words}>
          <span className={styles.question}>
            <Bone width="38px" height="38px" />
            <Bone width="16ch" />
          </span>
          <span className={styles.answer}>
            <b>
              <Bone width="7ch" />
            </b>
            <span>
              <Bone width="18ch" />
            </span>
          </span>
        </span>
        <div className={styles.forecast}>
          {LOADING_HEIGHTS.map((height, i) => (
            <Bone key={i} width="100%" height={`${height}%`} />
          ))}
        </div>
      </div>
    </Loading>
  );
}
