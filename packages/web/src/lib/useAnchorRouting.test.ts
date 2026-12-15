/**
 * Anchor-routing tests for the web host, in the web package's
 * node:test style: the standalone legal page paths and the
 * path-to-legal-page parser (the hook itself needs a DOM).
 */
import assert from "node:assert/strict";
import test from "node:test";

import { LEGAL_PATHS, legalPageFromPath } from "./useAnchorRouting";

await test("LEGAL_PATHS names each legal page's canonical path", () => {
  assert.deepEqual(LEGAL_PATHS, {
    consent: "/privacy/consent",
    privacy: "/privacy",
    terms: "/terms",
  });
});

await test("legalPageFromPath resolves every legal path, trailing slash included", () => {
  assert.equal(legalPageFromPath("/privacy"), "privacy");
  assert.equal(legalPageFromPath("/privacy/"), "privacy");
  assert.equal(legalPageFromPath("/terms"), "terms");
  assert.equal(legalPageFromPath("/privacy/consent"), "consent");
});

await test("legalPageFromPath returns null for non-legal paths", () => {
  assert.equal(legalPageFromPath("/"), null);
  assert.equal(legalPageFromPath("/search"), null);
  assert.equal(legalPageFromPath("/privacy/unknown"), null);
  assert.equal(legalPageFromPath(""), null);
});
