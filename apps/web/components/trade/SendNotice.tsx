import { DoneNotice } from "@/components/trade/DoneNotice";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Notice } from "@/components/ui/Notice";
import { transactionUrl } from "@/lib/explorer";
import { problemText } from "@/lib/stellar/send-text";
import type { SendState } from "@/lib/stellar/use-send";

/** How a transaction ended, with a link to it once the network has it. */
export function SendNotice({ state, doneText }: { state: SendState; doneText: string }) {
  if (state.kind === "done") return <DoneNotice text={doneText} hash={state.hash} />;
  if (state.kind !== "problem") return null;
  const { problem } = state;
  return (
    <Notice tone={problem.kind === "unconfirmed" ? "warning" : "bad"} isLive>
      <p>{problemText(problem)}</p>
      {"hash" in problem && <ExternalLink href={transactionUrl(problem.hash)}>View transaction</ExternalLink>}
    </Notice>
  );
}
