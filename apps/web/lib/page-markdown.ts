/** Marks an element that belongs to the page but not to its text, such as a button. */
export const NOT_IN_TEXT = "data-not-in-text";

/** The text of an article as Markdown, to paste into notes or a chat. */
export function toMarkdown(article: Element): string {
  return blocksOf(article)
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function blocksOf(parent: Element): string[] {
  return [...parent.children].flatMap((element) => {
    if (element.hasAttribute(NOT_IN_TEXT) || element.getAttribute("aria-hidden") === "true") return [];
    const { tagName } = element;
    const heading = /^H([1-4])$/.exec(tagName)?.[1];
    if (heading) return [`${"#".repeat(Number(heading))} ${lineOf(element)}`];
    if (tagName === "P" || tagName === "FIGCAPTION") return [lineOf(element)];
    if (tagName === "PRE") return ["```\n" + (element.textContent ?? "").trimEnd() + "\n```"];
    if (tagName === "UL" || tagName === "OL") {
      const items = [...element.children].map((item, i) => {
        const mark = tagName === "OL" ? `${i + 1}.` : "-";
        return `${mark} ${lineOf(item)}`;
      });
      return [items.join("\n")];
    }
    if (tagName === "DL") {
      const pairs = [...element.children].map((pair) => `- ${[...pair.children].map(lineOf).join(": ")}`);
      return [pairs.join("\n")];
    }
    if (tagName === "TABLE") return [tableOf(element)];
    return blocksOf(element);
  });
}

function tableOf(table: Element): string {
  const rows = [...table.querySelectorAll("tr")].map((row) => [...row.children].map(lineOf));
  const [head = [], ...body] = rows.map((cells) => `| ${cells.join(" | ")} |`);
  const line = `|${" --- |".repeat(rows[0]?.length ?? 0)}`;
  return [head, line, ...body].join("\n");
}

function lineOf(element: Element): string {
  const text = [...element.childNodes].map((node) => {
    if (!(node instanceof Element)) return node.textContent ?? "";
    if (node.getAttribute("aria-hidden") === "true") return "";
    const inner = lineOf(node);
    if (node instanceof HTMLAnchorElement) return `[${inner}](${node.href})`;
    if (node.tagName === "CODE") return `\`${inner}\``;
    return /^(H\d|P|DIV)$/.test(node.tagName) ? `${inner} ` : inner;
  });
  return text.join("").replace(/\s+/g, " ").trim();
}
