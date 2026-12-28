"use client";

import { ChartLineIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { PriceAsset } from "@fair-guess/kit/price-asset";

import { CreateButton } from "@/components/create/CreateButton";
import { CreatedPanel } from "@/components/create/CreatedPanel";
import { CreateForm } from "@/components/create/CreateForm";
import { CreateFrame } from "@/components/create/CreateFrame";
import { CreatePreview } from "@/components/create/CreatePreview";
import { PoolNotice } from "@/components/create/PoolNotice";
import { Button } from "@/components/ui/Button";
import { Facts } from "@/components/ui/Facts";
import { Placeholder } from "@/components/ui/Placeholder";
import {
  closeAfter,
  type CreateInput,
  draftMarket,
  FIRST_INPUT,
  type NewMarket,
  openingRate,
  readPool,
  type ReadyMarket,
} from "@/lib/create-form";
import { formatTime } from "@/lib/format";
import { findRate } from "@/lib/known-markets";
import { marketTitle } from "@/lib/market-text";
import { useKnownMarkets, useMarketTime } from "@/lib/use-known-markets";

import styles from "./MarketCreator.module.css";

const NOTHING = "–";

/** What the wallet was asked to sign. It stays on the screen while price and time move on. `created` is
    `null` until the network has the market. */
type SentMarket = { market: ReadyMarket; created: NewMarket | null };

/** The first forecast of a new market on the left, and the form that describes it on the right. */
export function MarketCreator() {
  const router = useRouter();
  const known = useKnownMarkets();
  const time = useMarketTime();
  const [input, setInput] = useState<CreateInput>(FIRST_INPUT);
  const [sent, setSent] = useState<SentMarket | null>(null);
  const fields = useRef<HTMLDivElement>(null);
  const now = sent?.market.draft.opened_at ?? time;

  /** Next.js keeps the state of a page that the visitor left and only runs its cleanups. Coming back starts a
      new market, but one that is still being signed stays. */
  useLayoutEffect(() => () => setSent((last) => (last?.created ? null : last)), []);

  const { asset, width } = input;
  const closesAt = closeAfter(asset, input.length, now);
  const pool = readPool(input.pool);
  const rateOf = (option: PriceAsset) => openingRate(findRate(known, option), option, now);
  const rate = rateOf(asset);
  const draft =
    sent?.market.draft ?? (rate === null ? null : draftMarket({ asset, rate, width, closesAt, now }));
  const poolSize = sent?.market.pool ?? (pool.ok ? pool.value : null);
  const createdId = sent?.created?.id ?? null;
  /** The contract counts the length from its own clock, a few seconds later, which can move this time. */
  const tradingEnds =
    (createdId === null ? undefined : known.markets.get(createdId)?.trading_ends_at) ??
    draft?.trading_ends_at;

  function startAgain(): void {
    /** The fields have to be open again before they can take the focus from the button that goes away. */
    flushSync(() => setSent(null));
    fields.current?.querySelector("button")?.focus();
  }

  function renderPreview() {
    if (draft) return <CreatePreview draft={draft} pool={poolSize} />;
    if (!known.hasList) {
      return (
        <Placeholder
          icon={<WarningCircleIcon size={28} aria-hidden />}
          text="The price could not be loaded"
          action={
            <Button variant="secondary" onClick={() => router.refresh()}>
              Try again
            </Button>
          }
        />
      );
    }
    return (
      <Placeholder
        icon={<ChartLineIcon size={28} aria-hidden />}
        text={`There is no recent price for ${asset.asset}, so no market can be created on it right now. If this stays, the clock of this device may be wrong.`}
      />
    );
  }

  const ticket = (
    <>
      <div ref={fields} className={styles.fields} inert={sent !== null}>
        <CreateForm
          input={input}
          rateOf={rateOf}
          resultTime={formatTime(closesAt)}
          poolProblem={pool.ok ? null : pool.error}
          onChange={(change) => setInput({ ...input, ...change })}
        />
      </div>
      <div className={styles.order}>
        <Facts
          facts={[
            { name: "Trading stops", value: tradingEnds === undefined ? NOTHING : formatTime(tradingEnds) },
          ]}
        />
        {sent?.created ? (
          <CreatedPanel created={sent.created} onAgain={startAgain} />
        ) : (
          <CreateButton
            market={draft && poolSize !== null ? { draft, pool: poolSize } : null}
            onStart={(market) => setSent({ market, created: null })}
            onEnd={(created) => setSent((last) => (last && created ? { ...last, created } : null))}
          />
        )}
        <p className={styles.terms}>
          The <Link href="/terms">terms</Link> apply to every market.
        </p>
      </div>
    </>
  );

  return (
    <>
      <CreateFrame asset={asset} title={draft && marketTitle(draft)} ticket={ticket}>
        {renderPreview()}
      </CreateFrame>
      <PoolNotice feed={asset.feed} />
    </>
  );
}
