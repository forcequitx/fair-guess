"use client";

import { useEffect, useState } from "react";

const SHOWN_MS = 1_800;

/** Copies a text, and says for a moment that it is copied. */
export function useCopy(): { isCopied: boolean; copy: (text: string) => void } {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  return {
    isCopied,
    copy: (text) =>
      void navigator.clipboard.writeText(text).then(
        () => setIsCopied(true),
        () => setIsCopied(false),
      ),
  };
}
