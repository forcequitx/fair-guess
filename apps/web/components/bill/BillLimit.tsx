import { ForecastChart } from "@/components/chart/ForecastChart";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
import { ClosingTime } from "@/components/market/ClosingTime";
import type { BillMarket } from "@/lib/bill-form";
import { formatWholeMoney } from "@/lib/format";
import { type Span, spanLabel, unitOf, volumeText } from "@/lib/market-text";
import { useRate } from "@/lib/use-known-markets";

type Props = {
  market: BillMarket;
  /** The size of the bill in its own currency. */
  amount: number;
  /** The most the bill costs with what is planned or held, and without it. */
  most: number;
  mostWithout: number;
  /** The lowest rate down to which both numbers hold. */
  lowest: string;
  /** The results that pay, or `null` without protection. */
  covered: Span | null;
};

/** The limit on the cost of a bill, over the forecast with the results that pay for it. */
export function BillLimit({ market, amount, most, mostWithout, lowest, covered }: Props) {
  const { source, chances } = market;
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
        {
          name: "At most without protection",
          value: formatWholeMoney(mostWithout),
          note: rate === null ? undefined : `${formatWholeMoney(amount / rate)} at today’s rate`,
        },
        {
          name: "Protection pays",
          value: covered ? spanLabel(source, chances.length, covered) : "Nothing",
          note: covered ? unit : undefined,
        },
      ]}
      foot={[volumeText(market), <ClosingTime key="closing" market={market} />]}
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
