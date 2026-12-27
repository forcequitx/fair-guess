"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useSyncExternalStore } from "react";

import { addNews, knownMarkets, learn, type MarketNews } from "@/lib/known-markets";
import { KnownMarketsContext } from "@/lib/use-known-markets";
import { useStore } from "@/lib/use-store";

/** Doubles with each try, up to a minute. */
const RETRY_MS = 5_000;
const LONGEST_RETRY_MS = 60_000;

type Props = {
  /** What the server read for this page. `null` when it could not. */
  news: MarketNews | null;
  /** The page without its numbers, for the first HTML. */
  skeleton: ReactNode;
  children: ReactNode;
};

const neverChanges = () => () => {};

/** Gives a page its markets, first from the server and then live. The titles contain times of the visitor's
    own time zone, which only the browser knows, so the content is written there. */
export function KnownMarketsProvider({ news, skeleton, children }: Props) {
  const router = useRouter();
  const isInBrowser = useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
  const live = useStore(knownMarkets);
  const known = news ? addNews(live, news) : live;

  useEffect(() => {
    if (news) {
      learn(news);
      return;
    }
    let pause = RETRY_MS;
    let timer: ReturnType<typeof setTimeout>;
    const tryLater = () => {
      timer = setTimeout(() => {
        if (!document.hidden) router.refresh();
        pause = Math.min(LONGEST_RETRY_MS, pause * 2);
        tryLater();
      }, pause);
    };
    tryLater();
    return () => clearTimeout(timer);
  }, [news, router]);

  return <KnownMarketsContext value={known}>{isInBrowser ? children : skeleton}</KnownMarketsContext>;
}
