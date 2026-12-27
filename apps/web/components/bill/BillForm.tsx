import { AmountField } from "@/components/ui/AmountField";
import { Chip } from "@/components/ui/Chip";
import { Tabs } from "@/components/ui/Tabs";
import { TextField } from "@/components/ui/TextField";
import { BILL_CURRENCIES, type BillInput } from "@/lib/bill-form";
import { formatWholeMoney } from "@/lib/format";
import { parseNumber } from "@/lib/ticket";

import styles from "./BillForm.module.css";

const BUDGETS = [100, 250, 500, 1_000];

type Props = {
  bill: BillInput;
  /** The day in the date field, which is empty until a market suggests one. */
  dateText: string;
  onChange: (change: Partial<BillInput>) => void;
};

/** What the visitor says about a bill, and how much protection may cost. */
export function BillForm({ bill, dateText, onChange }: Props) {
  const unit = BILL_CURRENCIES.find(({ value }) => value === bill.currency)?.unit ?? "";
  return (
    <>
      <Tabs
        label="Currency of the bill"
        options={BILL_CURRENCIES}
        chosen={bill.currency}
        onChoose={(currency) => onChange({ currency })}
      />
      <AmountField
        label="Bill"
        note={`In ${unit}`}
        value={bill.amount}
        onChange={(amount) => onChange({ amount })}
      />
      <TextField
        label="Payment date"
        type="date"
        value={dateText}
        onChange={(pickedDate) => onChange({ pickedDate })}
      />
      <div>
        <AmountField
          label="Budget"
          note="In test USDC"
          sign="$"
          value={bill.budget}
          onChange={(budget) => onChange({ budget })}
        />
        <div className={styles.chips}>
          {BUDGETS.map((choice) => (
            <Chip
              key={choice}
              isChosen={choice === parseNumber(bill.budget)}
              onClick={() => onChange({ budget: String(choice) })}
            >
              {formatWholeMoney(choice)}
            </Chip>
          ))}
        </div>
      </div>
    </>
  );
}
