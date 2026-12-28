import type { ReactNode } from "react";

import type { PriceAsset } from "@fair-guess/kit/price-asset";

import { MenuOption } from "@/components/ui/MenuOption";
import { SelectRow } from "@/components/ui/SelectRow";
import { LENGTHS } from "@/lib/create-form";

type Props = {
  feed: PriceAsset["feed"];
  /** The chosen one of `LENGTHS`, in seconds. */
  length: number;
  /** When the result comes, as the line shows it. */
  time: ReactNode;
  onChange: (length: number) => void;
};

/** How long the new market runs until its result. */
export function ResultSelect({ feed, length, time, onChange }: Props) {
  return (
    <SelectRow label="Result" value={time}>
      {LENGTHS[feed].map(({ seconds, text }) => (
        <MenuOption key={text} text={text} isChosen={seconds === length} onClick={() => onChange(seconds)} />
      ))}
    </SelectRow>
  );
}
