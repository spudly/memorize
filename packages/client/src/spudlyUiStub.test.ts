/**
 * Contract test for the @spudly/ui test double (spudlyUiStub),
 * following the client stub contract tests' pattern: the stub
 * stands in for exactly the widget surface the migrated page
 * composes, as distinct named functions that render nothing
 * whatever their props, so contract tests can assert rendered
 * element trees by component identity; its `useVoice` stand-in
 * carries the DS voice defaults' shape with the exact default
 * labels, and its `tokens` stand-in pins only the spacing steps
 * BoundedList indexes, at the DS scale's values (spacing[n] =
 * n * 4px), plus the small font-size step ARE the stub's
 * contract, observable without reading source.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the stub's surface and values is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import * as stub from "./spudlyUiStub";

type StubComponent = (props: never) => unknown;

const COMPONENTS: { name: string; component: StubComponent; props: Record<string, unknown> }[] = [
  { name: "ScreenContainer", component: stub.ScreenContainer, props: { children: "page" } },
  { name: "BackLink", component: stub.BackLink, props: { href: "/verses" } },
  {
    name: "BlankWord",
    component: stub.BlankWord,
    props: { word: "faith", revealed: false, index: 0, total: 3 },
  },
  { name: "Button", component: stub.Button, props: { children: "Save", variant: "primary" } },
  { name: "Badge", component: stub.Badge, props: { children: "New", tone: "info" } },
  { name: "LoadingCardRow", component: stub.LoadingCardRow, props: {} },
  { name: "Card", component: stub.Card, props: { children: "body" } },
  { name: "Alert", component: stub.Alert, props: { children: "Careful", severity: "warning" } },
  { name: "FieldRow", component: stub.FieldRow, props: { children: "field" } },
  { name: "SearchField", component: stub.SearchField, props: { value: "ether", grow: true } },
  { name: "Spinner", component: stub.Spinner, props: { label: "Loading" } },
  { name: "StepDots", component: stub.StepDots, props: { count: 4, activeIndex: 1 } },
  { name: "Text", component: stub.Text, props: { children: "hello", variant: "body" } },
  { name: "VerseText", component: stub.VerseText, props: { children: "Ether 12:27" } },
  { name: "ButtonRow", component: stub.ButtonRow, props: { children: "buttons" } },
  { name: "Col", component: stub.Col, props: { children: "column", center: true } },
  { name: "Row", component: stub.Row, props: { children: "row", middle: true } },
  { name: "Spacer", component: stub.Spacer, props: { y: "l" } },
  { name: "AppTopBar", component: stub.AppTopBar, props: { brand: { label: "Emindray" } } },
  { name: "ContextualTopBar", component: stub.ContextualTopBar, props: { header: { title: "Verses" } } },
  { name: "BigFooterShell", component: stub.BigFooterShell, props: { children: "page" } },
  { name: "TabBarView", component: stub.TabBarView, props: { tabs: [] } },
  { name: "FeedbackBubbleView", component: stub.FeedbackBubbleView, props: { open: false } },
  { name: "Tabs", component: stub.Tabs, props: { activeId: "verses" } },
  { name: "FixedActionBanner", component: stub.FixedActionBanner, props: { position: "top" } },
  { name: "TextLink", component: stub.TextLink, props: { children: "Privacy", href: "/privacy" } },
  { name: "BoxSkeleton", component: stub.BoxSkeleton, props: { height: 120 } },
  {
    name: "SkeletonPanel",
    component: stub.SkeletonPanel,
    props: { children: "bones", accessibilityState: { busy: true } },
  },
  { name: "TextSkeleton", component: stub.TextSkeleton, props: { lines: 3 } },
];

test("the stub exports exactly the widget surface it stands in for", () => {
  assert.deepEqual(
    Object.keys(stub).sort(),
    [...COMPONENTS.map(({ name }) => name), "tokens", "useVoice"].sort(),
  );
});

test("every stubbed component is a distinct function carrying its export name", () => {
  const functions = COMPONENTS.map(({ component }) => component);
  assert.equal(new Set(functions).size, functions.length, "each widget is its own function");
  for (const { name, component } of COMPONENTS) {
    assert.equal(component.name, name, "contract tests assert identity by the named function");
  }
});

test("every stubbed component renders nothing, whatever its props", () => {
  for (const { name, component, props } of COMPONENTS) {
    assert.equal(component(props as never), null, name);
    assert.equal(component({} as never), null, `${name} with no props`);
  }
});

test("useVoice returns the DS voice defaults for the copied banner views", () => {
  assert.deepEqual(stub.useVoice(), {
    consentBannerView: { acceptLabel: "Accept", declineLabel: "Decline" },
    installBannerView: { dismissLabel: "Dismiss" },
  });
  assert.notEqual(stub.useVoice(), stub.useVoice(), "each call builds a fresh voice object");
});

test("tokens pins the DS spacing scale and the small font-size step", () => {
  assert.deepEqual(stub.tokens.spacing, [0, 4, 8, 12, 16, 20, 24, 28, 32]);
  for (const [index, value] of stub.tokens.spacing.entries()) {
    assert.equal(value, index * 4, `spacing[${String(index)}] is ${String(index)} * 4px`);
  }
  assert.equal(stub.tokens.typography.fontSize.sm, 14);
});
