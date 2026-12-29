import { Notice } from "@/components/ui/Notice";

/** What can happen to the pool of a new market. */
export function PoolNotice() {
  return (
    <Notice>
      <p>
        The pool can be lost in full, and a market cannot be cancelled. What is left comes back with the fees.
      </p>
    </Notice>
  );
}
