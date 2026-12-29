import { Bone } from "@/components/ui/Bone";
import { formatMoney } from "@/lib/format";
import type { OwnAmount } from "@/lib/stellar/use-own-worth";

type Props = {
  amount: OwnAmount;
  format?: (amount: number) => string;
  /** The place that a loading amount takes. */
  width?: string;
};

/** Money of the connected wallet, or a dash when it could not be read. */
export function AmountText({ amount, format = formatMoney, width = "6ch" }: Props) {
  if (amount === "loading") return <Bone width={width} />;
  if (amount !== "unavailable") return format(amount);
  return (
    <>
      <span aria-hidden>–</span>
      <span className="visually-hidden">Not available</span>
    </>
  );
}
