/**
 * Contract test for the svg sound-module web stub, in the web
 * package's node:test style, following the client stub contract
 * tests' pattern: the stub replaces a native-only TurboModule
 * whose only consumer is the touch-sound feature no rendered
 * component uses, so the module's whole surface is a null
 * default export and nothing else IS the stub's contract,
 * observable without reading source.
 */
import assert from "node:assert/strict";
import test from "node:test";

import soundModule, * as namespace from "./svgSoundModuleStub.ts";

await test("the stub's default export is null", () => {
  assert.equal(soundModule, null);
});

await test("the stub has no named exports", () => {
  assert.deepEqual(Object.keys(namespace).sort(), ["default"]);
});
