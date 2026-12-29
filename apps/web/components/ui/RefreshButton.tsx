"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/Button";

/** Asks the server for the content of the page once more, and shows until the answer that it does. */
export function RefreshButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  return (
    <Button variant="secondary" isBusy={isPending} onClick={() => startTransition(() => router.refresh())}>
      Try again
    </Button>
  );
}
