import { PUBLIC_PAGES } from "@/lib/public-pages";
import { SITE } from "@/lib/site";

export function GET(): Response {
  const links = PUBLIC_PAGES.map(({ path, title }) => `- [${title}](${new URL(path, SITE.url).href})`);
  const text = [`# ${SITE.name}`, "", `> ${SITE.summary} ${SITE.tagline}`, "", "## Pages", "", ...links, ""];
  return new Response(text.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
