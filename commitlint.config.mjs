const MAX_WORDS = 8;

export default {
  extends: ["@commitlint/config-conventional"],
  plugins: [
    {
      rules: {
        "subject-max-words": ({ subject }) => [
          (subject ?? "").split(/\s+/).length <= MAX_WORDS,
          `the subject must have at most ${MAX_WORDS} words`,
        ],
      },
    },
  ],
  rules: {
    "body-empty": [2, "always"],
    "footer-empty": [2, "always"],
    "subject-max-words": [2, "always"],
    "type-enum": [2, "always", ["feat", "fix", "refactor", "chore", "docs", "test", "ci"]],
  },
};
