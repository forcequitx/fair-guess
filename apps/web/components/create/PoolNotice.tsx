import type { PriceAsset } from "@fair-guess/kit/price-asset";

import { Notice } from "@/components/ui/Notice";

/** What can happen to the pool of a new market. The feeds of currencies can repeat one value for hours. */
export function PoolNotice({ feed }: { feed: PriceAsset["feed"] }) {
  return (
    <Notice>
      <p>
        The pool pays the winners, so it can be lost in full, but never more than that. Once everyone is paid,
        the rest comes back to the wallet with the 1% fee of every trade. A market cannot be changed or
        cancelled.
      </p>
      {feed === "currencies" && (
        <p>
          If the price stands still before the result, everyone is refunded and the pool comes back without
          fees.
        </p>
      )}
    </Notice>
  );
}
