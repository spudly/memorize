/**
 * Coverage ratchet gate for spudly/memorize#211 (tranche 1), mirroring
 * design-system #1032 / PR #1202.
 *
 * Stephen's rule (2026-12-04):
 * 1. Every non-test module in packages/* with runtime code must have
 *    unit tests (colocated `*.test.ts(x)`) — utilities, hooks, helpers
 *    and services included, not just components. Modules with no
 *    executable code (pure type-only or pure re-export modules,
 *    detected here as modules with no runtime export) are exempt:
 *    there is nothing to assert.
 * 2. Every React component module (a `.tsx` module with a runtime
 *    export) must additionally have colocated Storybook stories
 *    (`*.stories.tsx`).
 * 3. Platform-specific modules must additionally have a colocated
 *    native test (`*.native.test.ts(x)`), per the decided native
 *    parity model on #211. A module is platform-specific when it has
 *    a platform-extension sibling (`.native.` / `.ios.` / `.android.`
 *    file), branches on `Platform.OS` / `Platform.select`, or imports
 *    a platform-extension module.
 *
 * Exclusions (memorize layout choices): enumeration covers packages/*
 * only and skips node_modules, dist and generated directories, test
 * and story files themselves, config files (`*.config.*`), and
 * declaration files (`.d.ts`). Storybook host infrastructure is not
 * product code, so it is also skipped: `.storybook/` and
 * `.rnstorybook/` directories (including the generated
 * `storybook.requires.ts`), `storybook/` host directories,
 * and `*.demos.tsx` story-demo fixtures.
 *
 * This gate is a RATCHET, not a big-bang: `coverageAllowlist.json`
 * (next to this file) records today's gaps exactly. The tests below
 * fail in both directions —
 * - a gap that is NOT on the allowlist fails (new/changed code must
 *   land with its tests and stories), and
 * - an allowlist entry whose gap has been filled fails too (the
 *   entry must be removed in the same change, so the list only
 *   ever shrinks).
 * Backfill tranches burn the allowlist down; when it empties the
 * gate is fully strict.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const packagesRoot = join(root, "packages");

type Allowlist = {
  missingUnitTest: string[];
  missingStory: string[];
  missingNativeTest: string[];
};

const allowlist = JSON.parse(
  readFileSync(join(root, "scripts", "coverageAllowlist.json"), "utf8"),
) as Allowlist;

/** Strip block and line comments so scans see code, not prose. */
function stripComments(source: string): string {
  return source
    .replaceAll(/\/\*[\s\S]*?\*\//g, "")
    .replaceAll(/(^|[^:])\/\/.*$/gm, "$1");
}

const SKIPPED_DIRS = new Set([
  "node_modules",
  "dist",
  "generated",
  ".storybook",
  ".rnstorybook",
  "storybook",
]);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIPPED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const PLATFORM_SUFFIX = /\.(native|android|ios|web)$/;

function stemNoExt(path: string): string {
  return path.replace(/\.(ts|tsx)$/, "");
}

function stemNoPlatform(path: string): string {
  return stemNoExt(path).replace(PLATFORM_SUFFIX, "");
}

function existsAny(stem: string, suffixes: string[]): boolean {
  return suffixes.some((suffix) => existsSync(stem + suffix));
}

function hasUnitTest(path: string): boolean {
  return (
    existsAny(stemNoExt(path), [".test.ts", ".test.tsx"]) ||
    existsAny(stemNoPlatform(path), [
      ".test.ts",
      ".test.tsx",
      ".native.test.ts",
      ".native.test.tsx",
    ])
  );
}

function hasStory(path: string): boolean {
  return (
    existsAny(stemNoExt(path), [".stories.tsx", ".stories.ts"]) ||
    existsAny(stemNoPlatform(path), [".stories.tsx", ".stories.ts"])
  );
}

function hasNativeTest(path: string): boolean {
  return (
    existsAny(stemNoExt(path), [".native.test.ts", ".native.test.tsx"]) ||
    existsAny(stemNoPlatform(path), [".native.test.ts", ".native.test.tsx"])
  );
}

const PLATFORM_FILES = [
  ".native.ts",
  ".native.tsx",
  ".android.ts",
  ".android.tsx",
  ".ios.ts",
  ".ios.tsx",
];

function isPlatformSpecific(path: string, code: string): boolean {
  const noplat = stemNoPlatform(path);
  if (
    PLATFORM_FILES.some(
      (suffix) => noplat + suffix !== path && existsSync(noplat + suffix),
    )
  )
    return true;
  if (code.includes("Platform.OS") || code.includes("Platform.select"))
    return true;
  for (const match of code.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- capture group 1 is required by the regex
    const target = join(dirname(path), match[1]!);
    if (PLATFORM_FILES.some((suffix) => existsSync(target + suffix)))
      return true;
  }
  return false;
}

export type Inventory = Allowlist & {
  totalModules: number;
  totalComponents: number;
  totalPlatformSpecific: number;
};

export function computeInventory(): Inventory {
  const missingUnitTest: string[] = [];
  const missingStory: string[] = [];
  const missingNativeTest: string[] = [];
  let totalModules = 0;
  let totalComponents = 0;
  let totalPlatformSpecific = 0;
  const modules = walk(packagesRoot).filter(
    (path) =>
      (path.endsWith(".ts") || path.endsWith(".tsx")) &&
      !path.includes(".test.") &&
      !path.includes(".stories.") &&
      !path.endsWith(".d.ts") &&
      !path.includes(".demos.") &&
      !path.includes(".config."),
  );
  for (const path of modules) {
    const code = stripComments(readFileSync(path, "utf8"));
    const hasRuntimeExport =
      /export\s+(async\s+)?(function|const|let|var|class|enum)\b/.test(code) ||
      /export\s+default\s+(?!type\b)/.test(code);
    if (!hasRuntimeExport) continue; // pure type-only / re-export module: nothing to assert
    totalModules += 1;
    const rel = relative(root, path);
    if (!hasUnitTest(path)) missingUnitTest.push(rel);
    if (path.endsWith(".tsx")) {
      totalComponents += 1;
      if (!hasStory(path)) missingStory.push(rel);
    }
    if (isPlatformSpecific(path, code)) {
      totalPlatformSpecific += 1;
      if (!hasNativeTest(path)) missingNativeTest.push(rel);
    }
  }
  return {
    missingUnitTest: missingUnitTest.sort(),
    missingStory: missingStory.sort(),
    missingNativeTest: missingNativeTest.sort(),
    totalModules,
    totalComponents,
    totalPlatformSpecific,
  };
}

function assertRatchet(
  name: string,
  current: string[],
  allowed: string[],
): void {
  const allowedSet = new Set(allowed);
  const currentSet = new Set(current);
  const newGaps = current.filter((entry) => !allowedSet.has(entry));
  const stale = allowed.filter((entry) => !currentSet.has(entry));
  assert.deepEqual(
    newGaps,
    [],
    `${name}: new coverage gaps not on the #211 allowlist (land the test/story with the code, or — for a deliberate tranche-1 exception — add the module to scripts/coverageAllowlist.json in the same change): ${newGaps.join(", ")}`,
  );
  assert.deepEqual(
    stale,
    [],
    `${name}: allowlist entries whose gap has been filled — remove them from scripts/coverageAllowlist.json in the same change so the ratchet only shrinks: ${stale.join(", ")}`,
  );
}

test("coverage ratchet: unit tests for every non-test module (#211)", () => {
  assertRatchet(
    "missingUnitTest",
    computeInventory().missingUnitTest,
    allowlist.missingUnitTest,
  );
});

test("coverage ratchet: stories for every component module (#211)", () => {
  assertRatchet(
    "missingStory",
    computeInventory().missingStory,
    allowlist.missingStory,
  );
});

test("coverage ratchet: native tests for platform-specific modules (#211)", () => {
  assertRatchet(
    "missingNativeTest",
    computeInventory().missingNativeTest,
    allowlist.missingNativeTest,
  );
});
