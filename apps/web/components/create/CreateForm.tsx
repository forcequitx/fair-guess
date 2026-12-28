import { PRICE_INTERVAL } from "@fair-guess/kit/price-market";

import { AmountField } from "@/components/ui/AmountField";
import { Chip } from "@/components/ui/Chip";
import { Tabs } from "@/components/ui/Tabs";
import { TextField } from "@/components/ui/TextField";
import { ASSETS, type CreateInput, LENGTHS, POOLS, startOf, WIDTHS } from "@/lib/create-form";
import { formatMoney, formatWholeMoney } from "@/lib/format";
import { KIND_NAMES } from "@/lib/market-text";
import { useOwnBalances } from "@/lib/stellar/own-account";
import { parseNumber } from "@/lib/ticket";

import styles from "./CreateForm.module.css";

const FEEDS = [
  { value: "crypto", text: KIND_NAMES.crypto },
  { value: "currencies", text: KIND_NAMES.currencies },
] as const;

type Props = {
  input: CreateInput;
  /** What the field for the result shows. It is empty until the browser knows the time. */
  resultText: string;
  resultProblem: string | null;
  poolProblem: string | null;
  onChange: (change: Partial<CreateInput>) => void;
};

/** What the visitor decides about a new market. */
export function CreateForm({ input, resultText, resultProblem, poolProblem, onChange }: Props) {
  const { asset, result, width, pool } = input;
  const { feed } = asset;
  const { value: balances } = useOwnBalances();
  return (
    <>
      <Tabs
        label="Kind of price"
        options={FEEDS}
        chosen={feed}
        onChoose={(next) => next !== feed && onChange(startOf(next))}
      />
      <div className={styles.assets} role="group" aria-label={KIND_NAMES[feed]}>
        {ASSETS[feed].map((option) => (
          <Chip
            key={option.asset}
            isChosen={option.asset === asset.asset}
            onClick={() => onChange({ asset: option })}
          >
            {option.asset}
          </Chip>
        ))}
      </div>
      <div>
        <TextField
          /** A new field for each kind, because a browser drops a text that does not fit the new type. */
          key={feed}
          label="Result"
          type={feed === "crypto" ? "datetime-local" : "date"}
          step={feed === "crypto" ? PRICE_INTERVAL : undefined}
          value={resultText}
          onChange={(text) => onChange({ result: { kind: "typed", text } })}
          problem={resultProblem}
        />
        <div className={styles.choices} role="group" aria-label="Time until the result">
          {LENGTHS[feed].map(({ seconds, text }) => (
            <Chip
              key={text}
              isChosen={result.kind === "length" && result.seconds === seconds}
              onClick={() => onChange({ result: { kind: "length", seconds } })}
            >
              {text}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <p className={styles.name} aria-hidden>
          Forecast
        </p>
        <div className={styles.choices} role="group" aria-label="Forecast">
          {WIDTHS.map(({ factor, text }) => (
            <Chip key={text} isChosen={factor === width} onClick={() => onChange({ width: factor })}>
              {text}
            </Chip>
          ))}
        </div>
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
