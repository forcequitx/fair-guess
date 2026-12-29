import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";

/** Stands where a position would be, because nobody can say yet whether there is one. */
export function UnknownPosition({ onRetry }: { onRetry: () => void }) {
  return (
    <Notice tone="bad" isLive>
      <p>The positions of this wallet could not be loaded. They are safe on Stellar.</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </Notice>
  );
}
