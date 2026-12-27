"use client";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react/ssr";

import { NOT_IN_TEXT, toMarkdown } from "@/lib/page-markdown";
import { useCopy } from "@/lib/use-copy";

import styles from "./CopyPage.module.css";

/** Copies the article around it as Markdown. */
export function CopyPage() {
  const { isCopied, copy } = useCopy();
  return (
    <button
      type="button"
      className={styles.button}
      {...{ [NOT_IN_TEXT]: "" }}
      onClick={({ currentTarget }) => {
        const article = currentTarget.closest("article");
        if (article) copy(toMarkdown(article));
      }}
    >
      {isCopied ? <CheckIcon size={16} aria-hidden /> : <CopyIcon size={16} aria-hidden />}
      <span role="status">{isCopied ? "Copied" : "Copy page"}</span>
    </button>
  );
}
