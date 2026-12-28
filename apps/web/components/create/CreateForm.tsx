import type { ReactNode } from "react";

import type { PriceAsset } from "@fair-guess/kit/price-asset";

import { ForecastSelect } from "@/components/create/ForecastSelect";
import { PriceSelect } from "@/components/create/PriceSelect";
import { ResultSelect } from "@/components/create/ResultSelect";
import { AmountField } from "@/components/ui/AmountField";
import { Chip } from "@/components/ui/Chip";
import { type CreateInput, POOLS } from "@/lib/create-form";
import { formatMoney, formatWholeMoney } from "@/lib/format";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { parseNumber } from "@/lib/ticket";

import styles from "./CreateForm.module.css";

type Props = {
  input: CreateInput;
  /** The present price or rate of an asset, or `null` without a recent one. */
  rateOf: (asset: PriceAsset) => number | null;
  /** When the result comes. */
  resultTime: ReactNode;
  poolProblem: string | null;
  onChange: (change: Partial<CreateInput>) => void;
};

/** What the visitor decides about a new market. */
export function CreateForm({ input, rateOf, resultTime, poolProblem, onChange }: Props) {
  const { asset, length, width, pool } = input;
  const { value: balances } = useOwnBalances();
  return (
    <>
      <div className={styles.rows}>
        <PriceSelect asset={asset} rateOf={rateOf} onChange={onChange} />
        <ResultSelect
          feed={asset.feed}
          length={length}
          time={resultTime}
          onChange={(next) => onChange({ length: next })}
        />
        <ForecastSelect width={width} onChange={(next) => onChange({ width: next })} />
      </div>
      <div>
        <AmountField
          label="Pool"
          note={balances && `${formatMoney(balances.usdc ?? 0n)} cash`}
          sign="$"
          value={pool}
          onChange={(text) => onChange({ pool: text })}
          problem={poolProblem}
        />
        <div className={styles.pools}>
          {POOLS.map((choice) => (
            <Chip
              key={choice}
              isChosen={choice === parseNumber(pool)}
              onClick={() => onChange({ pool: String(choice) })}
            >
              {formatWholeMoney(choice)}
            </Chip>
          ))}
        </div>
      </div>
    </>
  );
}
