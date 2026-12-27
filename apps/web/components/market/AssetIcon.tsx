import {
  BriefcaseIcon,
  BuildingsIcon,
  ChatCircleDotsIcon,
  CurrencyBtcIcon,
  CurrencyDollarIcon,
  CurrencyEthIcon,
  CurrencyEurIcon,
  CurrencyGbpIcon,
  FactoryIcon,
  FilmSlateIcon,
  GraphicsCardIcon,
  PercentIcon,
  PlanetIcon,
  QuestionIcon,
  RocketLaunchIcon,
  ThermometerIcon,
} from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

import type { EventSource, PriceSource } from "@fair-guess/kit/market";

import styles from "./AssetIcon.module.css";

/** The part of a source that decides its picture. */
type Followed = Pick<PriceSource, "kind" | "asset"> | Pick<EventSource, "kind" | "unit">;
type Sign = { sign: ReactNode; look: string | undefined };

const PRICES: Record<string, Sign> = {
  BTC: { sign: <CurrencyBtcIcon weight="bold" />, look: styles.orange },
  ETH: { sign: <CurrencyEthIcon weight="bold" />, look: styles.indigo },
  SOL: { sign: "SOL", look: styles.purple },
  XRP: { sign: "XRP", look: styles.ink },
  XLM: { sign: <PlanetIcon weight="fill" />, look: styles.ink },
  EUR: { sign: <CurrencyEurIcon weight="bold" />, look: styles.blue },
  GBP: { sign: <CurrencyGbpIcon weight="bold" />, look: styles.purple },
  CAD: { sign: "C$", look: styles.red },
  MXN: { sign: "MX$", look: styles.green },
  BRL: { sign: "R$", look: styles.blue },
};
const OTHER_PRICE: Sign = { sign: <CurrencyDollarIcon weight="bold" />, look: styles.ink };

const TEMPERATURE: Sign = { sign: <ThermometerIcon weight="fill" />, look: styles.orange };
const JOBS: Sign = { sign: <BriefcaseIcon weight="fill" />, look: styles.blue };
const EVENTS: Record<string, Sign> = {
  posts: { sign: <ChatCircleDotsIcon weight="fill" />, look: styles.ink },
  dollars: { sign: <FilmSlateIcon weight="fill" />, look: styles.red },
  "dollars per hour": { sign: <GraphicsCardIcon weight="fill" />, look: styles.green },
  "dollars of company value": { sign: <BuildingsIcon weight="fill" />, look: styles.indigo },
  "degrees Celsius": TEMPERATURE,
  "degrees Fahrenheit": TEMPERATURE,
  percent: { sign: <PercentIcon weight="bold" />, look: styles.blue },
  jobs: JOBS,
  "job openings": JOBS,
  points: { sign: <FactoryIcon weight="fill" />, look: styles.blue },
  launches: { sign: <RocketLaunchIcon weight="fill" />, look: styles.ink },
};
const OTHER_EVENT: Sign = { sign: <QuestionIcon weight="bold" />, look: styles.ink };

function signOf(source: Followed): Sign {
  if (source.kind === "price") return PRICES[source.asset] ?? OTHER_PRICE;
  return EVENTS[source.unit] ?? OTHER_EVENT;
}

/** The picture of what a market follows. Its title always stands beside it. */
export function AssetIcon({ source, isLarge = false }: { source: Followed; isLarge?: boolean }) {
  const { sign, look } = signOf(source);
  return (
    <span className={`${styles.icon} ${look} ${isLarge ? styles.large : ""}`} aria-hidden>
      {sign}
    </span>
  );
}
