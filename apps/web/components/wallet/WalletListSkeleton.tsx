import { Bone } from "@/components/ui/Bone";
import { Loading } from "@/components/ui/Loading";

import styles from "./WalletDialog.module.css";

const NAME_WIDTHS = ["7ch", "6ch", "9ch", "5ch", "8ch", "7ch"];

/** The list of wallets while the code for them is loading. */
export function WalletListSkeleton() {
  return (
    <Loading what="the wallets">
      <div className={styles.wallets} style={{ overflow: "hidden" }}>
        {NAME_WIDTHS.map((width, i) => (
          <div key={i} className={styles.wallet}>
            <Bone width="34px" height="34px" />
            <Bone width={width} />
            <span>
              <Bone width="7ch" />
            </span>
          </div>
        ))}
      </div>
    </Loading>
  );
}
