"use client";

import { MoonIcon, SunIcon } from "@phosphor-icons/react/ssr";

import { switchTheme } from "@/lib/use-is-dark";

import styles from "./ThemeButton.module.css";

/** CSS shows the right icon, because the server does not know the theme. */
export function ThemeButton() {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label="Switch between light and dark"
      onClick={switchTheme}
    >
      <MoonIcon size={20} className={styles.moon} aria-hidden />
      <SunIcon size={20} className={styles.sun} aria-hidden />
    </button>
  );
}
