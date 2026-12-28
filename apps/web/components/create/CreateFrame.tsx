import type { ReactNode } from "react";

import type { PriceAsset } from "@fair-guess/kit/price-asset";

import { AssetIcon } from "@/components/market/AssetIcon";
import { TicketFrame } from "@/components/ui/TicketFrame";
import { pairOf } from "@/lib/create-form";

import styles from "./CreateFrame.module.css";

type Props = {
  asset: PriceAsset;
  /** The question of the new market. `null` until it is known when the market closes. */
  title: string | null;
  /** The first forecast, or what stands in its place. */
  children: ReactNode;
  /** The fields of the market and its button. */
  ticket: ReactNode;
};

/** The market to be in a large card, with the form that describes it beside it. */
export function CreateFrame({ asset, title, children, ticket }: Props) {
  return (
    <div className={styles.frame}>
      <TicketFrame
        picture={<AssetIcon source={{ kind: "price", asset: asset.asset }} size="large" />}
        topic={`New market · ${pairOf(asset)}`}
        title={title ?? "Create a market"}
        ticket={ticket}
      >
        {children}
      </TicketFrame>
    </div>
  );
}
