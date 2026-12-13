---
"@emindray/app": patch
"@emindray/client": patch
"@emindray/server": patch
"@emindray/types": patch
"@emindray/web": patch
---

Internal lint tooling with no user-visible effect: adopt the shared `spudly/require-colocated-files` rule (#211 adoption tranche) by bumping @spudly/eslint-config from 0.10.0 to 1.1.0, which folds the rule into `base` at 'warn'. eslint.config.ts re-states the rule with its `ignore` option carrying today's known gaps — the union of the missingUnitTest (101) and missingStory (40) lists in scripts/coverageAllowlist.json, 103 modules — so the rule reports only new gaps while backfill tranches shrink the list. The bump also reconciles the config for 1.1.0: the standalone styling/stack rules now live under the `spudly/` plugin namespace, non-code files (Markdown step docs, YAML data) are ignored instead of parsed as code, and unicorn/prefer-ternary plus unicorn/prefer-default-parameters are held at 'warn' because unicorn v80 expanded their detection over pre-existing app code (their sites burn down in a dedicated tranche).
