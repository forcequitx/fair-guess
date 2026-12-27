"use client";

import { Avatar, Style } from "@dicebear/core/lite";
import bears from "@dicebear/styles/bears.json";

/** The set "Bears" of DiceBear is in the public domain. */
const BEARS = new Style(bears);

/** Draws the bear of an address in the browser, so the address is not sent anywhere. */
export function BearPicture({ address }: { address: string }) {
  const picture = new Avatar(BEARS, { seed: address }).toDataUri();
  /** The picture is written into the page, so there is no file to optimise. */
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img src={picture} alt="" />;
}
