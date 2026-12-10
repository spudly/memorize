/**
 * Contract test for MemorizeReviewPage (memorize #182;
 * copied from spudly/design-system#49's contract test and
 * adapted to this host's test setup).
 *
 * The page is called directly and the element tree it
 * returns is inspected — the heading composing the due
 * count from the list itself, the nothing-due empty state
 * verbatim, the due list rendered through the shared
 * BoundedList with the rows' two outcome buttons reporting
 * the verse id ARE the rendered contract, observable
 * without reading source. Absences that are rendered
 * behavior (no invented dashboard stats, no Drill/Remove
 * actions, no status badge, no loading spinner) are
 * asserted on the returned tree and on the rows the list
 * renders.
 *
 * Host adaptations: the DS original loads the built page
 * from the DS dist with its internal test harness. Here the
 * page is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the
 * repo root) — the published @spudly/ui entry pulls in
 * react-native / react-native-svg, which a plain Node test
 * process cannot parse. "react-native" is likewise mapped
 * to reactNativeStub (BoundedList imports FlatList from
 * it). The DS test's built-barrel pin is dropped: the page
 * is exported from @emindray/client's MemorizeReviewPage
 * subpath, not from the package barrel — the barrel stays
 * free of @spudly/ui so plain-Node consumers of the engine
 * never load it. The shell assertions follow the host
 * copy's shell adaptation (memorize #189 pattern): no
 * BigFooterShell wrapper — the page renders directly in
 * ScreenContainer — and the host EmptyState copy carries
 * no icon prop (see EmptyState.tsx's header).
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import "./reactNativeStub";

import { BoundedList } from "./BoundedList";
import { EmptyState } from "./EmptyState";
import { Button, ButtonRow, Card, ScreenContainer, Text } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

type PageProps = Record<string, unknown>;

type PageComponent = (props: PageProps) => TestElement;

async function loadPage(): Promise<PageComponent> {
  const page = (await import("./MemorizeReviewPage")) as unknown as {
    MemorizeReviewPage: PageComponent;
  };
  return page.MemorizeReviewPage;
}

function screenChildren(tree: TestElement): TestElement[] {
  // The page renders its content directly in ScreenContainer —
  // @spudly/ui 17.2.0 exports no footer shell for it to wrap in
  // (see the shell adaptation note in the page's header).
  assert.equal(tree.type, ScreenContainer);
  const children = tree.props.children as TestElement | TestElement[];
  return Array.isArray(children) ? children : [children];
}

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  assert.ok(item !== undefined, `expected an element at index ${String(index)}`);
  return item;
}

function childElements(element: TestElement): TestElement[] {
  const raw: unknown = element.props.children;
  const list: unknown[] = Array.isArray(raw) ? raw : [raw];
  return list.filter((child): child is TestElement => typeof child === "object" && child !== null);
}

function textOf(element: TestElement): string {
  const children = element.props.children;
  return (Array.isArray(children) ? children : [children])
    .map((c) => (typeof c === "string" ? c : ""))
    .join("");
}

function collectTree(element: unknown, types: string[], labels: string[]): void {
  if (typeof element === "string") {
    labels.push(element);
    return;
  }
  if (typeof element !== "object" || element === null) {
    return;
  }
  const el = element as TestElement;
  if (typeof el.type === "function") {
    types.push(el.type.name);
  }
  const children: unknown = el.props.children;
  for (const child of Array.isArray(children) ? children : [children]) {
    collectTree(child, types, labels);
  }
}

const VERSES = [
  { id: "v1", reference: "Ether 12:27", text: "And if men come unto me" },
  { id: "v2", reference: "Moroni 10:4", text: "And when ye shall receive these things" },
];

function baseProps(overrides: PageProps = {}): PageProps {
  return {
    verses: VERSES,
    onRememberedPress: (_id: string) => {
      /* noop */
    },
    onForgotPress: (_id: string) => {
      /* noop */
    },
    ...overrides,
  };
}

test("the heading carries the due count from the list; the empty state matches the app verbatim", async () => {
  const MemorizeReviewPage = await loadPage();
  const headingChildren = screenChildren(MemorizeReviewPage(baseProps()));
  const heading = at(headingChildren, 0);
  const list = at(headingChildren, 1);
  assert.equal(heading.type, Text);
  assert.equal(heading.props.variant, "heading");
  assert.equal(textOf(heading), "Review (2 due)", "the heading composes the due count");
  assert.equal(typeof list.props.renderItem, "function", "a non-empty list renders rows");

  const emptyChildren = screenChildren(MemorizeReviewPage(baseProps({ verses: [] })));
  const emptyHeading = at(emptyChildren, 0);
  const emptyState = at(emptyChildren, 1);
  assert.equal(textOf(emptyHeading), "Review", "the empty branch renders the bare heading");
  assert.equal(emptyState.type, EmptyState);
  assert.equal(emptyState.props.title, "Nothing due");
  assert.equal(emptyState.props.body, "Nice work.", "the nothing-due copy matches the app verbatim");
  // #856: no host href -> no action; with browseHref the empty state
  // carries the link-form Browse action.
  assert.equal(emptyState.props.actionHref, undefined);
  const withAction = at(
    screenChildren(MemorizeReviewPage(baseProps({ verses: [], browseHref: "/verses" }))),
    1,
  );
  assert.equal(withAction.props.actionLabel, "Browse verses");
  assert.equal(withAction.props.actionHref, "/verses");
});

test("the due list renders through the shared BoundedList in the plain shell", async () => {
  const MemorizeReviewPage = await loadPage();
  const tree = MemorizeReviewPage(baseProps());
  assert.equal(tree.type, ScreenContainer, "the tab screens share the app's shell");
  const list = at(screenChildren(tree), 1);
  assert.equal(list.type, BoundedList, "the due list renders through BoundedList (#119, #547)");
  assert.equal(list.props.data, VERSES, "the list data is the verses as-is");
  const keyExtractor = list.props.keyExtractor as (verse: (typeof VERSES)[number]) => string;
  assert.equal(keyExtractor(at(VERSES, 0)), "v1", "rows key off the verse id");
});

test("row actions are exactly the two review outcomes, reporting the verse id", async () => {
  const MemorizeReviewPage = await loadPage();
  const remembered: string[] = [];
  const forgot: string[] = [];
  const tree = MemorizeReviewPage(
    baseProps({
      onRememberedPress: (id: string) => remembered.push(id),
      onForgotPress: (id: string) => forgot.push(id),
    }),
  );
  const list = at(screenChildren(tree), 1);
  const renderItem = list.props.renderItem as (info: { item: (typeof VERSES)[number] }) => TestElement;
  const rowElement = renderItem({ item: at(VERSES, 1) });
  const row = (rowElement.type as (props: PageProps) => TestElement)(rowElement.props);
  assert.equal(row.type, Card, "a due row is a card");
  const [reference, text, actions] = childElements(row) as [TestElement, TestElement, TestElement];
  assert.equal(reference.type, Text);
  assert.equal(reference.props.variant, "subheading");
  assert.equal(reference.props.children, "Moroni 10:4");
  assert.equal(text.props.variant, "verse");
  assert.equal(text.props.children, at(VERSES, 1).text);
  assert.equal(actions.type, ButtonRow);
  const [rememberedBtn, forgotBtn] = childElements(actions) as [TestElement, TestElement];
  assert.equal(rememberedBtn.type, Button);
  assert.equal(rememberedBtn.props.children, "I remembered it", "the primary outcome matches the app's");
  assert.equal(rememberedBtn.props.size, "sm");
  (rememberedBtn.props.onPress as () => void)();
  assert.deepEqual(remembered, ["v2"], "remembered reports the row's verse id");
  assert.equal(forgotBtn.type, Button);
  assert.equal(forgotBtn.props.children, "I forgot it", "the secondary outcome matches the app's");
  assert.equal(forgotBtn.props.variant, "secondary");
  (forgotBtn.props.onPress as () => void)();
  assert.deepEqual(forgot, ["v2"], "forgot reports the row's verse id");
});

test("the rendered tree has no invented dashboard, extra actions, badge, or loading state", async () => {
  const MemorizeReviewPage = await loadPage();
  const tree = MemorizeReviewPage(baseProps());
  const list = at(screenChildren(tree), 1);
  const renderItem = list.props.renderItem as (info: { item: (typeof VERSES)[number] }) => TestElement;
  const rowElement = renderItem({ item: at(VERSES, 0) });
  const row = (rowElement.type as (props: PageProps) => TestElement)(rowElement.props);
  const types: string[] = [];
  const labels: string[] = [];
  collectTree(tree, types, labels);
  collectTree(row, types, labels);
  for (const banned of ["StatCard", "ProgressBar", "Badge", "Spinner", "FlatList"]) {
    assert.ok(!types.includes(banned), `the review page must not render a ${banned}`);
  }
  for (const bannedLabel of ["Drill", "Remove"]) {
    assert.ok(!labels.includes(bannedLabel), `"${bannedLabel}" is the Verses screen's action, not this screen's`);
  }
});
