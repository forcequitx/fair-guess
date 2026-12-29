import { SendNotice } from "@/components/trade/SendNotice";
import { Notice } from "@/components/ui/Notice";
import { SEND_STAGE_TEXT } from "@/lib/stellar/send-text";
import type { Trading } from "@/lib/stellar/use-trade";

/** How the last trade of the visitor ended, or how far it is, after the ticket has gone. */
export function LastTrade({ trading: { state, doneText } }: { trading: Trading }) {
  if (state.kind !== "working") return <SendNotice state={state} doneText={doneText} />;
  return (
    <Notice isLive>
      <p>{SEND_STAGE_TEXT[state.stage]}</p>
    </Notice>
  );
}
