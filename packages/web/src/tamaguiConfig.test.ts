/**
 * Web tamaguiConfig tests, in the web package's node:test style
 * with the module-mock pattern: the DS surface is doubled by a
 * recording factory and a sentinel theme, so the module's one
 * job can be pinned without loading the real design system.
 *
 * The contract pinned here: the module creates the web app's
 * Tamagui config exactly once, through the DS factory with the
 * memorize theme, and exports the factory's result as
 * webTamaguiConfig — the single config creation per app entry
 * the module's header requires (mirrors the app package's
 * tamaguiConfig suite).
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

const themeDouble = { name: "memorize-theme-double" };
const configDouble = { theme: themeDouble };
const factoryCalls: unknown[] = [];

mock.module("@spudly/ui/themes", {
  exports: {
    memorizeTheme: themeDouble,
  },
});

mock.module("@spudly/ui/tamagui.config", {
  exports: {
    createTamaguiConfig: (theme: unknown): unknown => {
      factoryCalls.push(theme);
      return configDouble;
    },
  },
});

const { webTamaguiConfig } = await import("./tamaguiConfig");

await test("the config is created through the DS factory with the memorize theme, once", () => {
  assert.deepEqual(factoryCalls, [themeDouble], "one creation, with the DS memorize theme");
});

await test("webTamaguiConfig is exactly the factory's result", () => {
  assert.equal(webTamaguiConfig, configDouble);
  assert.deepEqual(webTamaguiConfig, { theme: themeDouble });
});
