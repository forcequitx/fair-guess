/** @type {import("prettier").Config} */
export default {
  printWidth: 110,
  overrides: [{ files: "*.md", options: { printWidth: 120 } }],
};
