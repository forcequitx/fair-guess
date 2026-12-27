"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Notice } from "@/components/ui/Notice";
import { isConnectionLost, openLiveConnection } from "@/lib/live-connection";
import { useStore } from "@/lib/use-store";

import styles from "./LiveConnection.module.css";

/** Keeps every number on the site current, whichever page is open, and says when it cannot. */
export function LiveConnection() {
  const router = useRouter();
  const isLost = useStore(isConnectionLost);
  useEffect(() => openLiveConnection(() => router.refresh()), [router]);
  if (!isLost) return null;
  return (
    <div className={styles.lost}>
      <Notice tone="warning" isLive>
        <p>The connection was interrupted. Figures may be out of date. Reconnecting.</p>
      </Notice>
    </div>
  );
}
