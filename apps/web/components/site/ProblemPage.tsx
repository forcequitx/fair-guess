import type { ReactNode } from "react";

import { Panel } from "@/components/ui/Panel";
import { Placeholder } from "@/components/ui/Placeholder";

import styles from "./ProblemPage.module.css";

/** Takes the place of a page that does not exist or that failed. */
export function ProblemPage(props: { icon: ReactNode; title: string; text: string; action: ReactNode }) {
  const { icon, title, text, action } = props;
  return (
    <>
      <h1 className={styles.title}>{title}</h1>
      <Panel>
        <Placeholder icon={icon} text={text} action={action} />
      </Panel>
    </>
  );
}
