import { ForecastChart } from "@/components/chart/ForecastChart";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
import { ClosingTime } from "@/components/market/ClosingTime";
import type { BillMarket } from "@/lib/bill-form";
import { formatShortMoney, formatWholeMoney } from "@/lib/format";
import { type Span, spanLabel, unitOf } from "@/lib/market-text";
import { useRate } from "@/lib/use-known-markets";

type Props = {
  market: BillMarket;
  /** The most the bill costs with what is planned or held, and without it. */
  most: number;
  mostWithout: number;
  /** The lowest rate down to which both numbers hold. */
  lowest: string;
  /** The results that pay, or `null` without protection. */
  covered: Span | null;
};

/** The limit on the cost of a bill, over the forecast with the results that pay for it. */
export function BillLimit({ market, most, mostWithout, lowest, covered }: Props) {
  const { source, chances, volume } = market;
  const rate = useRate(source);
  const unit = unitOf(source);
  return (
    <ForecastWithFacts
      facts={[
        {
          name: "The bill costs at most",
          value: formatWholeMoney(most),
          note: `${covered ? "Protection included, down" : "Down"} to ${lowest} ${unit}`,
        },
        { name: "Without protection", value: formatWholeMoney(mostWithout) },
        {
          name: "Protection pays",
          value: covered ? spanLabel(source, chances.length, covered) : "Nothing",
          note: covered ? unit : undefined,
        },
      ]}
      foot={[`${formatShortMoney(volume)} Vol.`, <ClosingTime key="closing" market={market} />]}
    >
      <ForecastChart
        source={source}
        chances={chances}
        span={covered}
        mark={rate === null ? null : { name: "Now", rate }}
        fillsHeight
      />
    </ForecastWithFacts>
  );
}
