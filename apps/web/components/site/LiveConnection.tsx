"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Notice } from "@/components/ui/Notice";
import { liveState, openLiveConnection } from "@/lib/live-connection";
import { useStore } from "@/lib/use-store";

import styles from "./LiveConnection.module.css";

const TEXTS = {
  interrupted: "Reconnecting. Figures may be out of date.",
  behind: "Stellar does not answer right now. Figures may be out of date.",
};

/** Keeps every number on the site current, whichever page is open, and says when it cannot. */
export function LiveConnection() {
  const router = useRouter();
  const state = useStore(liveState);
  useEffect(() => openLiveConnection(() => router.refresh()), [router]);
  if (state === "current") return null;
  return (
    <div className={styles.outdated}>
      <Notice tone="warning" isLive>
        <p>{TEXTS[state]}</p>
      </Notice>
    </div>
  );
}
