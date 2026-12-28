import type { PriceAsset } from "@fair-guess/kit/price-asset";

import { AssetIcon } from "@/components/market/AssetIcon";
import { MenuOption } from "@/components/ui/MenuOption";
import { SelectRow } from "@/components/ui/SelectRow";
import { Tabs } from "@/components/ui/Tabs";
import { ASSETS, type CreateInput, pairOf, startOf } from "@/lib/create-form";
import { assetName, formatAssetRate, KIND_NAMES } from "@/lib/market-text";

import styles from "./PriceSelect.module.css";

const FEEDS = [
  { value: "crypto", text: KIND_NAMES.crypto },
  { value: "currencies", text: KIND_NAMES.currencies },
] as const;

type Props = {
  asset: PriceAsset;
  /** The present price or rate, or `null` without a recent one. */
  rateOf: (asset: PriceAsset) => number | null;
  onChange: (change: Partial<CreateInput>) => void;
};

/** The coin or the currency that the new market follows. */
export function PriceSelect({ asset, rateOf, onChange }: Props) {
  const { feed } = asset;

  function renderOption(option: PriceAsset) {
    const rate = rateOf(option);
    return (
      <MenuOption
        key={option.asset}
        picture={<AssetIcon source={{ kind: "price", asset: option.asset }} size="small" />}
        text={assetName(option.asset)}
        note={rate === null ? undefined : formatAssetRate(option, rate)}
        isChosen={option.asset === asset.asset}
        onClick={() => onChange({ asset: option })}
      />
    );
  }

  return (
    <SelectRow
      label="Price"
      value={
        <>
          <AssetIcon source={{ kind: "price", asset: asset.asset }} size="small" />
          {pairOf(asset)}
        </>
      }
    >
      <div className={styles.feeds}>
        <Tabs
          label="Kind of price"
          options={FEEDS}
          chosen={feed}
          onChoose={(next) => next !== feed && onChange(startOf(next))}
        />
      </div>
      {ASSETS[feed].map(renderOption)}
    </SelectRow>
  );
}
