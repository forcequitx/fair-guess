import { Notice } from "@/components/ui/Notice";

/** What the protection of a bill does not do by itself. */
export function PayoutNotice() {
  return (
    <Notice>
      <p>The payout arrives after the result. A refund returns only the cost.</p>
    </Notice>
  );
}
