import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["**/.next/**", "**/dist/**", "**/node_modules/**", "**/next-env.d.ts", "contracts/**"]),
  {
    extends: [nextVitals, nextTypescript],
    files: ["apps/web/**"],
    settings: { next: { rootDir: "apps/web" } },
  },
  {
    extends: [tseslint.configs.recommended],
    files: ["apps/{keeper,indexer}/**", "packages/**", "scripts/**"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-floating-promises": [
        "error",
        { allowForKnownSafeCalls: [{ from: "package", name: "test", package: "node:test" }] },
      ],
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      eqeqeq: ["error", "always", { null: "ignore" }],
    },
  },
  /** What runs on the server only may write to its log. */
  { files: ["apps/web/**"], ignores: ["apps/web/queries/**"], rules: { "no-console": "error" } },
  prettier,
]);
