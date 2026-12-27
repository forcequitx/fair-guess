import amountStyles from "@/components/ui/AmountField.module.css";
import { Bone } from "@/components/ui/Bone";
import tabStyles from "@/components/ui/Tabs.module.css";

import stepStyles from "./RangeSteps.module.css";
import styles from "./TradeTicket.module.css";

const CHIP_WIDTHS = ["47px", "49px", "55px", "63px"];

/** The trade ticket while its market is loading. It goes inside `Loading`, which switches it off. */
export function TicketSkeleton() {
  return (
    <div className={styles.ticket}>
      <div className={styles.head}>
        <Bone width="38px" height="38px" />
        <div className={styles.names}>
          <p className={styles.question}>
            <Bone width="16ch" />
          </p>
          <p className={styles.choice}>
            <b>
              <Bone width="13ch" />
            </b>
          </p>
        </div>
        <p className={styles.price}>
          <Bone width="4ch" />
        </p>
      </div>
      <div className={styles.actions}>
        <div className={tabStyles.tabs}>
          <button type="button" className={tabStyles.tab} aria-pressed>
            Buy
          </button>
          <button type="button" className={tabStyles.tab}>
            Sell
          </button>
        </div>
      </div>
      <div className={stepStyles.ends}>
        {["From", "To"].map((name) => (
          <div key={name} className={stepStyles.end}>
            <span className={stepStyles.name}>{name}</span>
            <span />
            <span className={stepStyles.value}>
              <Bone width="7ch" />
            </span>
          </div>
        ))}
      </div>
      <div>
        <div className={amountStyles.row}>
          <span className={amountStyles.label}>Amount</span>
          <span className={`${amountStyles.number} ${amountStyles.isEmpty}`}>$0</span>
        </div>
        <div className={styles.chips}>
          {CHIP_WIDTHS.map((width) => (
            <Bone key={width} width={width} height="30px" />
          ))}
        </div>
      </div>
      <Bone width="100%" height="50px" />
      <p className={styles.terms}>
        <Bone width="26ch" />
      </p>
    </div>
  );
}
