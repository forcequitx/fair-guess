import type { MetadataRoute } from "next";

import { PUBLIC_PAGES } from "@/lib/public-pages";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map(({ path, changed }) => ({
    url: new URL(path, SITE.url).href,
    lastModified: changed,
  }));
}
