import { ForecastChart } from "@/components/chart/ForecastChart";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
import type { MarketDraft } from "@/lib/create-form";
import { formatMoney } from "@/lib/format";
import { formatRate, spanLabel, unitOf } from "@/lib/market-text";
import { likelySpan } from "@/lib/range-choice";

const LIKELY = 0.8;

type Props = {
  draft: MarketDraft;
  /** In dollars. `null` while the field has no usable number. */
  pool: number | null;
};

/** The first forecast of a market that is not created yet, with what its creator can lose. */
export function CreatePreview({ draft: { source, chances }, pool }: Props) {
  const rate = source.opening_rate;
  const span = likelySpan(chances, LIKELY);
  return (
    <ForecastWithFacts
      facts={[
        {
          name: source.inverted ? `Rate now, ${unitOf(source)}` : "Price now",
          value: formatRate(source, rate),
        },
        { name: "Likely range, 80%", value: spanLabel(source, chances.length, span) },
        { name: "The pool can lose at most", value: pool === null ? "–" : formatMoney(pool) },
      ]}
    >
      <ForecastChart source={source} chances={chances} span={span} mark={{ name: "Now", rate }} fillsHeight />
    </ForecastWithFacts>
  );
}
