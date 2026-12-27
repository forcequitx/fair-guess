import { BookOpenTextIcon, UmbrellaIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { SITE } from "@/lib/site";

import styles from "./Promotions.module.css";

/** What the site is about, and what else it can do. `isBeside` stacks them next to a market. */
export function Promotions({ isBeside = false }: { isBeside?: boolean }) {
  return (
    <div className={`${styles.promotions} ${isBeside ? styles.isBeside : ""}`}>
      <section className={`${styles.card} ${styles.main}`}>
        <h2>{SITE.tagline}</h2>
        <p>One pool prices every range of the result, so one trade can cover any part of it.</p>
        <Link href="/docs/fair-guess-101" className={styles.button}>
          <BookOpenTextIcon size={18} weight="fill" aria-hidden />
          How it works
        </Link>
      </section>
      <section className={styles.card}>
        <h2>Protect a bill in pesos or reais</h2>
        <p>One trade puts a limit on what the bill can cost in dollars.</p>
        <Link href="/protect" className={styles.link}>
          <UmbrellaIcon size={18} weight="fill" aria-hidden />
          Plan protection
        </Link>
      </section>
    </div>
  );
}
