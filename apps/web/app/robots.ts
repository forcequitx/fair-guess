import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";

/** These collect pages to train models. Search engines, also those of AI services, are welcome. */
const TRAINING_BOTS = [
  "Amazonbot",
  "Applebot-Extended",
  "Bytespider",
  "CCBot",
  "ClaudeBot",
  "Google-Extended",
  "GPTBot",
  "meta-externalagent",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: ["OAI-SearchBot", "Claude-SearchBot"], allow: "/" },
      { userAgent: TRAINING_BOTS, disallow: "/" },
    ],
    sitemap: new URL("/sitemap.xml", SITE.url).href,
  };
}
