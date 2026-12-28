"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { DoneNotice } from "@/components/trade/DoneNotice";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import type { NewMarket } from "@/lib/create-form";
import { useKnownMarkets } from "@/lib/use-known-markets";

import styles from "./CreatedPanel.module.css";

type Props = {
  created: NewMarket;
  /** The terms the market was created with. */
  children: ReactNode;
  onAgain: () => void;
};

/** Takes the place of the form after a market was created. */
export function CreatedPanel({ created: { id, hash }, children, onAgain }: Props) {
  const { markets } = useKnownMarkets();
  const panel = useRef<HTMLDivElement>(null);

  /** The button that had the focus is gone with the form. On a phone the form is also much higher than this
      panel, so its end can leave the view. */
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest" });
  }, []);

  function renderLink() {
    if (id === null) {
      return (
        <ButtonLink href="/positions?list=markets" isWide>
          View portfolio
        </ButtonLink>
      );
    }
    /** The page of a market reads the indexer, which knows a new one a few seconds after the network. */
    if (!markets.has(id)) {
      return (
        <Button isWide isBusy>
          View market
        </Button>
      );
    }
    return (
      <ButtonLink href={`/markets/${id}`} isWide>
        View market
      </ButtonLink>
    );
  }

  return (
    <div ref={panel} className={styles.panel} tabIndex={-1}>
      <DoneNotice text="The market is created." hash={hash} />
      {children}
      <div className={styles.actions}>
        {renderLink()}
        <Button variant="secondary" isWide onClick={onAgain}>
          Create another
        </Button>
      </div>
    </div>
  );
}
