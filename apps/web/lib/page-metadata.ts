import type { Metadata } from "next";

import { SITE } from "@/lib/site";

export const SHARING_IMAGE = {
  url: "/sharing.png",
  width: 1200,
  height: 630,
  alt: `${SITE.name}: blue columns in the shape of a bell on white. ${SITE.tagline}`,
};

/** The title, description, address and sharing card of one public page. */
export function pageMetadata(page: { path: string; title?: string; description: string }): Metadata {
  const { path, title, description } = page;
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: title ?? `${SITE.name}: ${SITE.tagline}`,
      description,
      url: path,
      siteName: SITE.name,
      type: "website",
      images: [SHARING_IMAGE],
    },
    twitter: { card: "summary_large_image" },
  };
}
