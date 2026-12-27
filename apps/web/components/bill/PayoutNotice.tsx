import { Notice } from "@/components/ui/Notice";

/** What the protection of a bill does not do by itself. */
export function PayoutNotice() {
  return (
    <Notice>
      <p>
        The payout arrives in test USDC after the result. The bill itself is paid separately. If the market is
        refunded, the money for the protection comes back and the bill is not covered.
      </p>
    </Notice>
  );
}
