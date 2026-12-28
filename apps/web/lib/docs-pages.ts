import type { Metadata, Route } from "next";

import { pageMetadata } from "@/lib/page-metadata";

type PageOfDocs = { path: Route; title: string; description: string };
export type DocsGroup = { title: string; pages: PageOfDocs[] };

/** The two parts of the documentation, each with its own menu, in reading order. */
export const DOCS_TABS: { title: string; groups: DocsGroup[] }[] = [
  {
    title: "Guide",
    groups: [
      {
        title: "Getting started",
        pages: [
          {
            path: "/docs",
            title: "Overview",
            description: "The guide and the developer reference of Fair Guess.",
          },
          {
            path: "/docs/fair-guess-101",
            title: "Fair Guess 101",
            description: "What a market is, what a share pays, and how a trade works from start to end.",
          },
          {
            path: "/docs/first-trade",
            title: "Place a first trade",
            description: "From an empty browser to a signed trade, with free test money.",
          },
          {
            path: "/docs/wallets",
            title: "Wallets and test money",
            description: "The test wallet, other Stellar wallets, and where test USDC comes from.",
          },
        ],
      },
      {
        title: "Core concepts",
        pages: [
          {
            path: "/docs/distribution-markets",
            title: "Distribution markets",
            description: "What sets them apart from yes/no markets, and where the idea comes from.",
          },
          {
            path: "/docs/markets",
            title: "Markets and ranges",
            description: "The kinds of markets, how their ranges are cut, and the stages they pass.",
          },
          {
            path: "/docs/payouts",
            title: "Prices and payouts",
            description: "What decides the price of a share, what it pays, and one trade with every number.",
          },
          {
            path: "/docs/results",
            title: "Results and refunds",
            description: "Which prices and events decide a market, and when it is refunded.",
          },
        ],
      },
      {
        title: "Trading",
        pages: [
          {
            path: "/docs/selling",
            title: "Selling before the result",
            description: "How to sell shares early, and when the money arrives.",
          },
          {
            path: "/docs/fees",
            title: "Fees and limits",
            description: "What a trade costs, and the limits of trades and markets.",
          },
          {
            path: "/docs/bill-protection",
            title: "Bill protection",
            description: "How one trade limits the cost of a bill in another currency.",
          },
          {
            path: "/docs/create-a-market",
            title: "Create a market",
            description: "How to create a market on a price, and what its pool can win and lose.",
          },
          {
            path: "/docs/risks",
            title: "Risks",
            description: "What can go wrong, for traders and for liquidity pools.",
          },
        ],
      },
    ],
  },
  {
    title: "Developers",
    groups: [
      {
        title: "Build",
        pages: [
          {
            path: "/docs/developers",
            title: "Developer quickstart",
            description: "Read a live forecast in three ways, and find the right tool for a project.",
          },
          {
            path: "/docs/kit",
            title: "TypeScript kit",
            description: "Read markets, work out prices, and send trades from TypeScript.",
          },
          {
            path: "/docs/data-api",
            title: "Data API",
            description: "Markets, trades and results as JSON, and a live stream of every change.",
          },
        ],
      },
      {
        title: "Smart contract",
        pages: [
          {
            path: "/docs/contract",
            title: "The contract",
            description: "The public contract behind every market, and what it can do.",
          },
          {
            path: "/docs/forecasts-in-contracts",
            title: "Forecasts in other contracts",
            description: "How another Stellar contract reads a live forecast and uses it.",
          },
          {
            path: "/docs/events-and-errors",
            title: "Events and errors",
            description: "What the contract publishes after each action, and why it refuses a call.",
          },
        ],
      },
    ],
  },
];

export const DOCS_PAGES = DOCS_TABS.flatMap(({ groups }) => groups.flatMap(({ pages }) => pages));

export function docsTabAt(path: string) {
  return DOCS_TABS.find(({ groups }) => groups.some(({ pages }) => pages.some((page) => page.path === path)));
}

/** One page of the documentation with its place among the others. */
export function docsPageAt(path: string) {
  const index = DOCS_PAGES.findIndex((page) => page.path === path);
  const page = DOCS_PAGES[index];
  const group = docsTabAt(path)?.groups.find(({ pages }) => pages.some((other) => other.path === path));
  if (!page || !group) throw new Error(`${path} is missing in the list of documentation pages`);
  return { ...page, group: group.title, previous: DOCS_PAGES[index - 1], next: DOCS_PAGES[index + 1] };
}

export function docsMetadata(path: string): Metadata {
  return pageMetadata(docsPageAt(path));
}
