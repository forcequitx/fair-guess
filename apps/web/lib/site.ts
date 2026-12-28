import * as v from "valibot";

const siteUrl = v.parse(
  v.pipe(v.string("NEXT_PUBLIC_SITE_URL is missing"), v.url("NEXT_PUBLIC_SITE_URL must be an address")),
  process.env.NEXT_PUBLIC_SITE_URL,
);

export const SITE = {
  name: "Fair Guess",
  tagline: "Trade the range, not just yes or no.",
  summary:
    "The first distribution market on Stellar, a new kind of prediction market. Traders pick a range around their best guess, and win if the result lands inside. On testnet.",
  url: new URL(siteUrl),
};

export const REPOSITORY_URL = "https://github.com/forcequitx/fair-guess";
