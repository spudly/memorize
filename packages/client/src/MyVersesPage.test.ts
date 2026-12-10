/**
 * Contract test for MyVersesPage (memorize #184;
 * copied from spudly/design-system#49's contract test and
 * adapted to this host's test setup).
 *
 * The page is called directly and the element tree it
 * returns is inspected — the "My verses" heading, the
 * empty state verbatim when the list is empty, the verse
 * list rendered through the shared BoundedList, each row's
 * status badge (text = the status, tone from the app's
 * rule), optional next-review hint, Drill link carrying
 * the item's drill href, Remove button reporting the
 * verse id, and the loading branch's skeleton rows ARE
 * the rendered contract, observable without reading source.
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
 * is exported from @emindray/client's MyVersesPage
 * subpath, not from the package barrel — the barrel stays
 * free of @spudly/ui so plain-Node consumers of the engine
 * never load it. The shell assertions follow the host
 * copy's shell adaptation (memorize #189/#191/#192
 * pattern): no BigFooterShell wrapper — the page renders
 * directly in ScreenContainer — and no footer prop
 * crosses. The host EmptyState copy carries no icon prop
 * (see EmptyState.tsx's header), so the empty state's
 * decorative icon is asserted absent rather than present.
 * The stub needed two additions for this page: `Badge`
 * and `LoadingCardRow` (see spudlyUiStub.ts).
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import "./reactNativeStub";

import { BoundedList } from "./BoundedList";
import { EmptyState } from "./EmptyState";
import { LoadingScope } from "./LoadingScope";
import { Badge, Button, ButtonRow, Card, Col, LoadingCardRow, ScreenContainer, Text } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

type PageProps = Record<string, unknown>;

type PageComponent = (props: PageProps) => TestElement;

async function loadPage(): Promise<PageComponent> {
  const page = (await import("./MyVersesPage")) as unknown as {
    MyVersesPage: PageComponent;
  };
  return page.MyVersesPage;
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

function rawChildren(element: TestElement): unknown[] {
  const raw: unknown = element.props.children;
  return Array.isArray(raw) ? raw : [raw];
}

const VERSES = [
  {
    id: "v1",
    drillHref: "/drill/v1",
    reference: "Ether 12:27",
    text: "And if men come unto me",
    status: "memorized",
    nextReviewLabel: "Next review: Friday",
  },
  {
    id: "v2",
    drillHref: "/drill/v2",
    reference: "Moroni 10:4",
    text: "And when ye shall receive these things",
    status: "learning",
  },
];

function baseProps(overrides: PageProps = {}): PageProps {
  return {
    verses: VERSES,
    onRemoveVerse: (_id: string) => {
      /* noop */
    },
    ...overrides,
  };
}

function renderRow(tree: TestElement, item: unknown): TestElement {
  const list = at(screenChildren(tree), 1);
  const renderItem = list.props.renderItem as (info: { item: unknown }) => TestElement;
  const rowElement = renderItem({ item });
  return (rowElement.type as (props: PageProps) => TestElement)(rowElement.props);
}

test("the heading is the app screen's own; the shell is the plain ScreenContainer", async () => {
  const MyVersesPage = await loadPage();
  const tree = MyVersesPage(baseProps());
  assert.equal(tree.type, ScreenContainer, "the shell is the plain ScreenContainer (#547)");
  assert.equal(tree.props.footer, undefined, "no footer crosses — the host copy drops the shell props");
  const heading = at(screenChildren(tree), 0);
  assert.equal(heading.type, Text);
  assert.equal(heading.props.variant, "heading");
  assert.equal(heading.props.children, "My verses");
});

test("the empty branch carries the app's empty state verbatim; a non-empty list renders BoundedList", async () => {
  const MyVersesPage = await loadPage();
  const empty = at(screenChildren(MyVersesPage(baseProps({ verses: [] }))), 1);
  assert.equal(empty.type, EmptyState);
  assert.equal(empty.props.title, "No verses yet");
  assert.equal(empty.props.body, "Find one in the Search tab to get started.");
  // #856: no host href -> no action; with searchHref the empty state
  // carries the link-form Search action. The host EmptyState copy
  // carries no icon prop (the DS icon registry is internal), so no
  // icon crosses here — unlike the DS original's decorative glyph.
  assert.equal(empty.props.actionHref, undefined);
  assert.equal(empty.props.icon, undefined, "the host EmptyState copy carries no icon prop");
  const withAction = at(
    screenChildren(MyVersesPage(baseProps({ verses: [], searchHref: "/search" }))),
    1,
  );
  assert.equal(withAction.props.actionLabel, "Search verses");
  assert.equal(withAction.props.actionHref, "/search");

  const list = at(screenChildren(MyVersesPage(baseProps())), 1);
  assert.equal(list.type, BoundedList, "the list renders through BoundedList (#119)");
  assert.equal(list.props.data, VERSES);
  const keyExtractor = list.props.keyExtractor as (verse: (typeof VERSES)[number]) => string;
  assert.equal(keyExtractor(at(VERSES, 0)), "v1", "rows key off the verse id");
});

test("a row's badge text is the status and its tone follows the app's rule", async () => {
  const MyVersesPage = await loadPage();
  const tree = MyVersesPage(baseProps());
  const memorized = renderRow(tree, at(VERSES, 0));
  assert.equal(memorized.type, Card, "a verse row is a card");
  const [reference, badge, text] = childElements(memorized) as [TestElement, TestElement, TestElement];
  assert.equal(reference.type, Text);
  assert.equal(reference.props.variant, "subheading");
  assert.equal(reference.props.children, "Ether 12:27");
  assert.equal(badge.type, Badge);
  assert.equal(badge.props.children, "memorized", "the badge's text is the status itself");
  assert.equal(badge.props.tone, "mastery", "memorized maps to the mastery tone (#850)");
  assert.equal(text.props.variant, "verse");
  assert.equal(text.props.children, at(VERSES, 0).text);

  const learning = renderRow(tree, at(VERSES, 1));
  const learningBadge = at(childElements(learning), 1);
  assert.equal(learningBadge.props.children, "learning");
  assert.equal(learningBadge.props.tone, "info", "learning maps to the info tone");
});

test("the next-review line renders only when the app composed one", async () => {
  const MyVersesPage = await loadPage();
  const tree = MyVersesPage(baseProps());
  const withLabel = renderRow(tree, at(VERSES, 0));
  const hint = at(rawChildren(withLabel), 3) as TestElement;
  assert.equal(hint.type, Text);
  assert.equal(hint.props.variant, "hint");
  assert.equal(hint.props.children, "Next review: Friday");
  const withoutLabel = renderRow(tree, at(VERSES, 1));
  assert.equal(at(rawChildren(withoutLabel), 3), null, "no label renders no hint line");
});

test("row controls split on the navigation rule: Drill is a link, Remove an intent", async () => {
  const MyVersesPage = await loadPage();
  const removed: string[] = [];
  const tree = MyVersesPage(
    baseProps({
      onRemoveVerse: (id: string) => removed.push(id),
    }),
  );
  const row = renderRow(tree, at(VERSES, 0));
  const actions = at(childElements(row), 4);
  assert.equal(actions.type, ButtonRow);
  const [drill, remove] = childElements(actions) as [TestElement, TestElement];
  assert.equal(drill.type, Button);
  assert.equal(drill.props.children, "Drill");
  assert.equal(drill.props.size, "sm");
  assert.equal(
    drill.props.href,
    "/drill/v1",
    "Drill is Button's href form carrying the item's drill href (#248)",
  );
  assert.equal(drill.props.onPress, undefined, "Drill navigates — no drill press callback");
  assert.equal(remove.type, Button);
  assert.equal(remove.props.children, "Remove");
  assert.equal(remove.props.size, "sm");
  assert.equal(
    remove.props.variant,
    "secondary",
    "the Remove button mirrors the app's (small, secondary)",
  );
  (remove.props.onPress as () => void)();
  assert.deepEqual(removed, ["v1"], "Remove fires onRemoveVerse with the verse id");
});

test("the loading branch renders exactly 3 skeleton rows inside LoadingScope", async () => {
  const MyVersesPage = await loadPage();
  const tree = MyVersesPage(baseProps({ loading: true }));
  const scope = at(screenChildren(tree), 1);
  assert.equal(scope.type, LoadingScope, "the skeleton rows render inside a LoadingScope (#278)");
  assert.equal(scope.props.active, true);
  const col = scope.props.children as TestElement;
  assert.equal(col.type, Col);
  const rows = childElements(col);
  assert.equal(rows.length, 3, "exactly 3 skeleton rows render (#874)");
  for (const row of rows) {
    assert.equal(row.type, LoadingCardRow);
  }
});

test("the rendered tree has no spinner or render-slot content", async () => {
  const MyVersesPage = await loadPage();
  const tree = MyVersesPage(baseProps());
  const types: string[] = [];
  const walk = (node: unknown): void => {
    if (node === null || node === undefined || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const child of node) walk(child);
      return;
    }
    const el = node as TestElement;
    if (typeof el.type === "function") types.push(el.type.name);
    walk(el.props.children);
  };
  walk(tree);
  walk(renderRow(tree, at(VERSES, 0)));
  assert.ok(
    !types.includes("Spinner"),
    "no loading spinner renders — the app gates readiness above the tab",
  );
  assert.ok(!types.includes("FlatList"), "the page renders no FlatList of its own (#119)");
});
