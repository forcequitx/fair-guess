"use client";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

import { type CodeLanguage, highlight } from "@/lib/highlight";
import { NOT_IN_TEXT } from "@/lib/page-markdown";
import { useCopy } from "@/lib/use-copy";

import styles from "./CodeBlock.module.css";

type Sample = { name: string; language: CodeLanguage; code: string };

/** Code to copy. More than one sample shows the same thing in other languages. */
export function CodeBlock({ samples }: { samples: readonly [Sample, ...Sample[]] }) {
  const [name, setName] = useState(samples[0].name);
  const { isCopied, copy } = useCopy();
  const { code, language } = samples.find((sample) => sample.name === name) ?? samples[0];
  return (
    <div className={styles.block}>
      <div className={styles.bar} {...{ [NOT_IN_TEXT]: "" }}>
        {samples.length === 1 ? (
          <span className={styles.name}>{name}</span>
        ) : (
          <div role="group" aria-label="Language">
            {samples.map((sample) => (
              <button
                key={sample.name}
                type="button"
                className={styles.name}
                aria-pressed={sample.name === name}
                onClick={() => setName(sample.name)}
              >
                {sample.name}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className={styles.copy}
          aria-label={isCopied ? "Copied" : "Copy the code"}
          onClick={() => copy(code)}
        >
          {isCopied ? <CheckIcon size={17} aria-hidden /> : <CopyIcon size={17} aria-hidden />}
        </button>
      </div>
      <pre className={styles.code} tabIndex={0}>
        <code>
          {highlight(code, language).map(({ text, kind }, i) => (
            <span key={i} className={styles[kind]}>
              {text}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
