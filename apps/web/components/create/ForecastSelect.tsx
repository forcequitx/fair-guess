import { WidthPicture } from "@/components/create/WidthPicture";
import { MenuOption } from "@/components/ui/MenuOption";
import { SelectRow } from "@/components/ui/SelectRow";
import { WIDTHS } from "@/lib/create-form";

type Props = {
  /** One of the factors in `WIDTHS`. */
  width: number;
  onChange: (width: number) => void;
};

/** How wide the first forecast of the new market is. */
export function ForecastSelect({ width, onChange }: Props) {
  return (
    <SelectRow label="Forecast" value={WIDTHS.find(({ factor }) => factor === width)?.text}>
      {WIDTHS.map(({ factor, text }) => (
        <MenuOption
          key={text}
          picture={<WidthPicture factor={factor} />}
          text={text}
          isChosen={factor === width}
          onClick={() => onChange(factor)}
        />
      ))}
    </SelectRow>
  );
}
