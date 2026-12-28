import { ForecastChart } from "@/components/chart/ForecastChart";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
import type { MarketDraft } from "@/lib/create-form";
import { formatMoney, formatTime } from "@/lib/format";
import { formatRate, spanLabel, unitOf } from "@/lib/market-text";
import { likelySpan } from "@/lib/range-choice";

const LIKELY = 0.8;

type Props = {
  draft: MarketDraft;
  /** Unix seconds. */
  tradingEnds: number;
  /** In dollars. `null` while the field has no usable number. */
  pool: number | null;
};

/** The first forecast of a market that is not created yet, with what its creator can lose. */
export function CreatePreview({ draft, tradingEnds, pool }: Props) {
  const { source, chances, closes_at: closes } = draft;
  const rate = source.opening_rate;
  const span = likelySpan(chances, LIKELY);
  const unit = unitOf(source);
  return (
    <ForecastWithFacts
      facts={[
        {
          name: source.inverted ? "Rate now" : "Price now",
          value: formatRate(source, rate),
          note: unit,
        },
        { name: "Likely range, 80%", value: spanLabel(source, chances.length, span), note: unit },
        { name: "The pool can lose at most", value: pool === null ? "–" : formatMoney(pool) },
      ]}
      foot={[`Trading stops ${formatTime(tradingEnds)}`, `Result ${formatTime(closes)}`]}
    >
      <ForecastChart source={source} chances={chances} span={span} mark={{ name: "Now", rate }} />
    </ForecastWithFacts>
  );
}
