"use client";

import { useLayoutEffect } from "react";

import { THEME_SCRIPT } from "@/lib/theme";

import "./globals.css";

/** Replaces the whole document when the root layout fails, so it uses as little as possible. Only a reload
    runs the script of the root layout again, which sets the theme and the wallet. */
export default function GlobalError() {
  /** A script that React renders in the browser does not run, but one that is added by hand does. */
  useLayoutEffect(() => {
    const script = document.createElement("script");
    script.textContent = THEME_SCRIPT;
    document.head.append(script);
  }, []);

  return (
    <html lang="en">
      <body style={{ padding: 24, gap: 16, fontFamily: "sans-serif" }}>
        <title>Something went wrong</title>
        <h1>Something went wrong</h1>
        <p>Fair Guess could not start. Funds are held by the contract and are not affected.</p>
        <p>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </p>
      </body>
    </html>
  );
}
