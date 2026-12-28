import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";

import { SHARING_IMAGE } from "@/lib/page-metadata";
import { SITE } from "@/lib/site";
import { WALLET_SCRIPT } from "@/lib/stellar/remembered-wallet";
import { THEME_SCRIPT } from "@/lib/theme";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

/** Pages without a sharing card of their own inherit this one, so it has no title and no address. */
export const metadata: Metadata = {
  metadataBase: SITE.url,
  title: { default: `${SITE.name}: ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.summary,
  applicationName: SITE.name,
  openGraph: { siteName: SITE.name, type: "website", images: [SHARING_IMAGE] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0f12" },
  ],
};

/** The script sets the theme and the wallet on `<html>` before React starts, so its attributes differ from
    the server's. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${THEME_SCRIPT};${WALLET_SCRIPT}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
