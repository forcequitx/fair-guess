import type { Market } from "@fair-guess/kit/market";
import type { EventMarketTerms } from "@fair-guess/kit/operation";
import { toWeights } from "@fair-guess/kit/ranges";
import { toUnits } from "@fair-guess/kit/units";

import { openQuestions } from "./polymarket.ts";
import { fitsContract, isOpenEnough, largestChance, type Question } from "./question.ts";

const DAY = 24 * 60 * 60;
const MOST_DAYS_LEFT = 80;

type Series = {
  /** The number of the series on Polymarket. */
  id: number;
  name: string;
  /** What the ranges count. The web app chooses the topic and the icon of a market by it. */
  unit: string;
  /** How many markets of the series take trades at once. */
  most: number;
  /** In dollars. */
  backing: number;
  /** Trading stops for the last quarter. A question opens only with so much time left that its answer
      cannot be known before then. */
  leastDaysLeft: number;
};

/** The highest temperature is reached in the afternoon. In the cities furthest east that is about seven
    hours before the question ends at 12:00 UTC, and trading stops more than ten hours before. */
const weather = (id: number, city: string, scale: "Celsius" | "Fahrenheit" = "Celsius"): Series => ({
  id,
  name: `the weather in ${city}`,
  unit: `degrees ${scale}`,
  most: 2,
  backing: 1_000,
  leastDaysLeft: 1.75,
});

/** Statistics are published up to 16 hours before their question ends. */
const statistic = (id: number, name: string, unit = "percent"): Series => ({
  id,
  name,
  unit,
  most: 1,
  backing: 2_000,
  leastDaysLeft: 7,
});

/** What a thing costs or is worth on the last day. */
const lastDayValue = (id: number, name: string, unit: string): Series => ({
  id,
  name,
  unit,
  most: 1,
  backing: 2_000,
  leastDaysLeft: 4,
});

const posts = (id: number, name: string, most: number): Series => ({
  id,
  name,
  unit: "posts",
  most,
  backing: 2_000,
  leastDaysLeft: 0,
});

/** Questions Polymarket asks again and again. A series fits only if its answer is not known long before the
    question ends, unlike home prices, Tesla's deliveries, the views of a video, and the posts of a month,
    which can pass the highest range early. The result must also come soon after the end. For the opening
    weekends of films it takes up to 17 days. */
const SERIES: readonly Series[] = [
  posts(10816, "Elon Musk's posts in 2 days", 1),
  posts(10000, "Elon Musk's posts in a week", 2),

  weather(10005, "New York", "Fahrenheit"),
  weather(10728, "Miami", "Fahrenheit"),
  weather(10726, "Chicago", "Fahrenheit"),
  weather(11370, "Los Angeles", "Fahrenheit"),
  weather(10743, "Toronto"),
  weather(11169, "São Paulo"),
  weather(10744, "Buenos Aires"),
  weather(10006, "London"),
  weather(11168, "Paris"),
  weather(10740, "Tokyo"),
  weather(10742, "Seoul"),
  weather(11312, "Hong Kong"),
  weather(11314, "Singapore"),

  statistic(10007, "US inflation in a year"),
  statistic(10008, "US inflation in a month"),
  statistic(11905, "US core inflation in a year"),
  statistic(12054, "US core inflation in a month"),
  statistic(12060, "US producer prices"),
  statistic(12061, "US consumption prices in a month"),
  statistic(12062, "US consumption prices in a year"),
  statistic(10044, "US unemployment"),
  statistic(10978, "Canadian unemployment"),
  statistic(10783, "UK unemployment"),
  statistic(11963, "UK inflation"),
  statistic(10835, "Canadian inflation"),
  statistic(10490, "Argentine inflation"),
  statistic(10028, "new US jobs", "jobs"),
  statistic(11834, "US job openings", "job openings"),
  statistic(11832, "the US factory index", "points"),
  statistic(11847, "the US services index", "points"),

  { ...lastDayValue(12251, "US box office", "dollars"), most: 2 },
  lastDayValue(11550, "the rent of an H200 chip", "dollars per hour"),
  lastDayValue(11647, "the rent of an H100 chip", "dollars per hour"),
  lastDayValue(11551, "the rent of a B200 chip", "dollars per hour"),
  lastDayValue(12462, "the rent of an A100 chip", "dollars per hour"),
  lastDayValue(12988, "the rent of an RTX 6000 chip", "dollars per hour"),
  lastDayValue(12530, "Nvidia's value", "dollars of company value"),
  lastDayValue(12531, "Apple's value", "dollars of company value"),
  lastDayValue(12520, "Alphabet's value", "dollars of company value"),
  lastDayValue(12529, "Amazon's value", "dollars of company value"),
  /** Launches add up during the month, so most of it has to lie ahead. */
  { ...lastDayValue(11838, "SpaceX launches", "launches"), leastDaysLeft: 20 },
];

/** People can watch a count grow, so a question that names its start is taken only while most of its
    time is left. */
const LEAST_SHARE_LEFT = 0.6;

/** After so many series in a row that cannot be read, Polymarket is not working, and the others wait too. */
const MOST_FAILURES = 3;

/** The questions each series had when it was last read. A series with enough open markets is not read. */
const knownPages = new Map<number, string[]>();

/** The event markets that should be open and are not. A series that cannot be read is reported and skipped. */
export async function dueEvents(
  markets: readonly Market[],
  now: number,
  onProblem: (text: string) => void,
): Promise<EventMarketTerms[]> {
  const taken = new Map(
    markets.flatMap((market) => (market.source.kind === "event" ? [[market.source.page, market]] : [])),
  );
  const isTradable = (page: string) => now < (taken.get(page)?.trading_ends_at ?? 0);
  const due: EventMarketTerms[] = [];
  let failures = 0;
  /** One after another, which keeps the load on Polymarket low. */
  for (const series of SERIES) {
    if ((knownPages.get(series.id) ?? []).filter(isTradable).length >= series.most) continue;
    const questions = await openQuestions(series.id).catch(() => null);
    if (!questions) {
      onProblem(`Polymarket's questions about ${series.name} could not be read`);
      failures += 1;
      if (failures === MOST_FAILURES) break;
      continue;
    }
    failures = 0;
    knownPages.set(
      series.id,
      questions.map(({ page }) => page),
    );
    const tradable = questions.filter(({ page }) => isTradable(page));
    due.push(
      ...questions
        .filter((question) => !taken.has(question.page) && fitsContract(question))
        .filter((question) => hasTimeLeft(question, series, now) && isOpenEnough(question))
        .toSorted((a, b) => largestChance(a.ranges) - largestChance(b.ranges))
        .slice(0, Math.max(0, series.most - tradable.length))
        .map((question) => toTerms(question, series)),
    );
  }
  return due;
}

function hasTimeLeft({ startsAt, endsAt }: Question, { leastDaysLeft }: Series, now: number): boolean {
  const left = endsAt - now;
  if (left > MOST_DAYS_LEFT * DAY || left < leastDaysLeft * DAY) return false;
  return startsAt === null || (now >= startsAt && left >= LEAST_SHARE_LEFT * (endsAt - startsAt));
}

function toTerms({ title, page, ranges, endsAt }: Question, series: Series): EventMarketTerms {
  return {
    question: { title, page, unit: series.unit, labels: ranges.map(({ label }) => label) },
    weights: toWeights(ranges.map(({ chance }) => chance)),
    backing: toUnits(series.backing),
    closesAt: endsAt,
  };
}
