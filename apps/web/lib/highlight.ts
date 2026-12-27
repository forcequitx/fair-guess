export type CodeLanguage = "typescript" | "rust" | "shell" | "json";
export type CodePiece = { text: string; kind: "plain" | "comment" | "string" | "word" | "call" | "number" };

const WORDS =
  "import|from|export|const|let|await|async|function|return|if|else|new|for|of|pub|fn|use|struct|enum|trait|impl|type|true|false|null|curl|stellar";
const NAME = "[A-Za-z_][\\w]*";

/** Shell has `#` comments, and in Rust `#` starts an attribute. */
function rulesOf(language: CodeLanguage): RegExp {
  const comment = language === "shell" ? "(?<=^|\\s)#.*" : "\\/\\/.*";
  return new RegExp(
    [
      `(?<comment>${comment})`,
      "(?<string>\"[^\"\\n]*\"|'[^'\\n]*'|`[^`]*`)",
      `(?<word>\\b(?:${WORDS})\\b)`,
      `(?<call>\\b${NAME}(?=\\())`,
      "(?<number>\\b\\d[\\d_.]*\\b)",
      `(?<plain>${NAME})`,
    ].join("|"),
    "gm",
  );
}

/** Cuts code into pieces that get different colours. */
export function highlight(code: string, language: CodeLanguage): CodePiece[] {
  const pieces: CodePiece[] = [];
  let end = 0;
  for (const match of code.matchAll(rulesOf(language))) {
    const { comment, string, word, call, number } = match.groups ?? {};
    const kind =
      (comment && "comment") ||
      (string && "string") ||
      (word && "word") ||
      (call && "call") ||
      (number && "number");
    if (!kind) continue;
    if (match.index > end) pieces.push({ text: code.slice(end, match.index), kind: "plain" });
    pieces.push({ text: match[0], kind });
    end = match.index + match[0].length;
  }
  if (end < code.length) pieces.push({ text: code.slice(end), kind: "plain" });
  return pieces;
}
