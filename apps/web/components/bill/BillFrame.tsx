import type { ReactNode } from "react";

import { AssetIcon } from "@/components/market/AssetIcon";
import { TicketFrame } from "@/components/ui/TicketFrame";
import type { BillCurrency } from "@/lib/bill-form";

type Props = {
  currency: BillCurrency;
  title: string;
  /** The answer, or what stands in its place. */
  children: ReactNode;
  /** The fields of the bill and the trade. */
  ticket: ReactNode;
};

/** The question about one bill in a large card, with its ticket beside it. */
export function BillFrame({ currency, title, children, ticket }: Props) {
  return (
    <TicketFrame
      picture={<AssetIcon source={{ kind: "price", asset: currency }} size="large" />}
      topic={`Bill protection · USD/${currency}`}
      title={title}
      ticket={ticket}
    >
      {children}
    </TicketFrame>
  );
}
