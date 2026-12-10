/**
 * Contract test for MemorizeSettingsPage (memorize #183;
 * copied from spudly/design-system#127's contract test and
 * adapted to this host's test setup).
 *
 * The page is called directly and the element tree it
 * returns is inspected — the shell it renders in, the
 * "Settings" heading it carries, and the ABSENCE of any
 * other content (no Drive-sync section, #424; no API-key
 * section, #439; no spinner, no extra controls) ARE the
 * rendered contract, observable without reading source.
 *
 * Host adaptations: the DS original loads the built page
 * from the DS dist with its internal test harness. Here the
 * page is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the
 * repo root) — the published @spudly/ui entry pulls in
 * react-native / react-native-svg, which a plain Node test
 * process cannot parse. The DS test's built-barrel pin is
 * dropped: the page is exported from @emindray/client's
 * MemorizeSettingsPage subpath, not from the package
 * barrel — the barrel stays free of @spudly/ui so
 * plain-Node consumers of the engine never load it. The
 * shell assertions follow the host copy's shell adaptation
 * (memorize #189/#191 pattern): no BigFooterShell wrapper
 * — the page renders directly in ScreenContainer — and no
 * footer prop crosses.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { ScreenContainer, Text } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

type PageComponent = (props: Record<string, unknown>) => TestElement;

async function loadPage(): Promise<PageComponent> {
  const page = (await import("./MemorizeSettingsPage")) as unknown as {
    MemorizeSettingsPage: PageComponent;
  };
  return page.MemorizeSettingsPage;
}

test("the page renders its Settings heading in the plain ScreenContainer shell", async () => {
  const MemorizeSettingsPage = await loadPage();
  const tree = MemorizeSettingsPage({});
  assert.equal(tree.type, ScreenContainer, "the shell is the plain ScreenContainer (#547)");
  assert.equal(tree.props.footer, undefined, "no footer crosses — the host copy drops the shell props");
  const heading = tree.props.children as TestElement;
  assert.equal(heading.type, Text);
  assert.equal(heading.props.variant, "heading");
  assert.equal(heading.props.children, "Settings", "the heading is the app screen's own");
});

test("the page renders nothing else — no Drive, API-key, or loading content survives", async () => {
  const MemorizeSettingsPage = await loadPage();
  const tree = MemorizeSettingsPage({});
  assert.equal(tree.type, ScreenContainer);
  // The whole rendered content is the single heading element:
  // no cards, fields, buttons, or spinner elements exist in
  // the tree for the removed sections to hide behind.
  assert.ok(!Array.isArray(tree.props.children), "the screen renders exactly one element");
  const rendered = JSON.stringify(tree.props, (_key: string, value: unknown): unknown =>
    typeof value === "function" ? undefined : value,
  );
  for (const banned of [
    "Google Drive sync",
    "Connect Google Drive",
    "Sync with Drive",
    "Scripture source",
    "API key",
    "Save key",
    "Clear key",
    "Spinner",
    "loading",
  ]) {
    assert.ok(!rendered.includes(banned), `the rendered page must not contain "${banned}"`);
  }
});
