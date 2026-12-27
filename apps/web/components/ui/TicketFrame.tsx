import type { ReactNode } from "react";

import styles from "./TicketFrame.module.css";

type Props = {
  picture: ReactNode;
  topic: string;
  title: string;
  /** What the visitor fills in or follows, in the narrow card. */
  ticket: ReactNode;
  children: ReactNode;
};

/** The subject of a page in a large card, with its ticket beside it. */
export function TicketFrame({ picture, topic, title, ticket, children }: Props) {
  return (
    <div className={styles.frame}>
      <section className={styles.card}>
        <div className={styles.head}>
          {picture}
          <div>
            <p className={styles.topic}>{topic}</p>
            <h1>{title}</h1>
          </div>
        </div>
        {children}
      </section>
      <div className={styles.ticket}>{ticket}</div>
    </div>
  );
}
