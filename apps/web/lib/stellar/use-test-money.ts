"use client";

import { testMoney } from "@/lib/stellar/test-money";
import { useStore } from "@/lib/use-store";

/** How far the test money for this account is, or `null` when none was asked for. */
export function useTestMoney(address: string | null) {
  const money = useStore(testMoney);
  return address !== null && money.address === address ? money : null;
}
