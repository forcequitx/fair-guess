"use client";

import dynamic from "next/dynamic";

import styles from "./AccountPicture.module.css";

/** The parts of the bears weigh more than the rest of the header, so they load after it. */
const BearPicture = dynamic(() => import("@/components/wallet/BearPicture").then((file) => file.BearPicture));

type Props = {
  /** Without an address, the picture is an empty field. */
  address: string | null;
  /** A large square instead of a small circle. */
  isLarge?: boolean;
};

/** A bear that is the same every time for an address, so that two wallets are easy to tell apart. */
export function AccountPicture({ address, isLarge = false }: Props) {
  return (
    <span className={`${styles.picture} ${isLarge ? styles.large : ""}`}>
      {address && <BearPicture address={address} />}
    </span>
  );
}
