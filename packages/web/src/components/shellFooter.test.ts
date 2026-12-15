/**
 * Shell footer tests for the web host (#199), in the web package's
 * node:test style: the Explore column mirrors the tabs, the Legal
 * column carries the three live legal destinations, and the Account
 * column switches on sign-in state.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { buildShellFooter } from "./shellFooter";

const tabs = [
  { label: "My verses", href: "/" },
  { label: "Search", href: "/search" },
];

const columnHrefs = (footer: ReturnType<typeof buildShellFooter>, title: string): string[] => {
  const column = footer.columns.find((entry) => entry.title === title);
  assert.ok(column, `no column titled "${title}"`);
  return column.links.map((link) => link.href);
};

await test("buildShellFooter brands the footer with the verses tab and three columns", () => {
  const footer = buildShellFooter(tabs, false);
  assert.deepEqual(footer.brand, { label: "Emindray", href: "/" });
  assert.deepEqual(
    footer.columns.map((column) => column.title),
    ["Explore", "Legal", "Account"],
  );
});

await test("the Explore column mirrors the given tabs", () => {
  const footer = buildShellFooter(tabs, false);
  assert.deepEqual(columnHrefs(footer, "Explore"), ["/", "/search"]);
});

await test("the Legal column carries the three live legal destinations", () => {
  const footer = buildShellFooter(tabs, false);
  assert.deepEqual(columnHrefs(footer, "Legal"), ["/privacy", "/terms", "/privacy/consent"]);
});

await test("the Account column is Settings when signed in and the auth paths when signed out", () => {
  assert.deepEqual(columnHrefs(buildShellFooter(tabs, true), "Account"), ["/settings"]);
  assert.deepEqual(columnHrefs(buildShellFooter(tabs, false), "Account"), ["/sign-in", "/sign-up"]);
});
