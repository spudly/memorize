/**
 * Contract test for MemorizationSessionPage (memorize #181;
 * consolidated into @emindray/client under memorize #190;
 * copied from spudly/design-system#49's contract test and
 * adapted to this host's test setup).
 *
 * The page is called directly and the element tree it returns
 * is inspected — the BackLink wired to onBack, the
 * reference heading, the round hint composed from the round
 * view-model, the StepDots driven by the same numbers, the
 * passage as VerseText in a Card with BlankWord blanks
 * reporting their word index, the warning feedback alert, and
 * the advance button whose label switches on the final round
 * ARE the rendered contract, observable without reading
 * source. Absences that are rendered behavior (no
 * loading/complete state, no ProgressBar, no End session, no
 * text entry) are asserted on the returned tree.
 *
 * Host adaptation: the DS original loads the built page from
 * the DS dist with its internal test harness. Here the page is
 * imported from source, with "@spudly/ui" redirected to the
 * local spudlyUiStub by the client Jest project's
 * moduleNameMapper (see jest.config.cjs at the repo root) —
 * the published @spudly/ui entry pulls in react-native /
 * react-native-svg, which a plain Node test process cannot
 * parse. (The first host harness used node:module register()
 * hooks for the redirect, but this package is CommonJS: the
 * page's imports compile to require(), which never sees ESM
 * resolve hooks, so the real @spudly/ui loaded and the test
 * could not run at all. Jest's mapper is the CommonJS-side
 * redirect.) The DS test's built-barrel pin is dropped: the
 * page is exported from @emindray/client's
 * MemorizationSessionPage subpath, not from the package
 * barrel — the barrel stays free of @spudly/ui so plain-Node
 * consumers of the engine (e.g. the hosts' model tests) never
 * load it.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import {
  Alert,
  BackLink,
  BlankWord,
  Button,
  Card,
  ScreenContainer,
  StepDots,
  Text,
  VerseText,
} from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

type PageProps = Record<string, unknown>;

type PageComponent = (props: PageProps) => TestElement;

async function loadPage(): Promise<PageComponent> {
  const page = (await import("./MemorizationSessionPage")) as unknown as {
    MemorizationSessionPage: PageComponent;
  };
  return page.MemorizationSessionPage;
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
  // Children are typed as elements above, but at runtime a
  // Text's children are strings — filter on the raw value.
  const raw: unknown = element.props.children;
  const list: unknown[] = Array.isArray(raw) ? raw : [raw];
  return list.filter((child): child is TestElement => typeof child === "object" && child !== null);
}

function textOf(element: TestElement): string {
  const children = element.props.children;
  return (Array.isArray(children) ? children : [children]).map(String).join("");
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

const WORDS = [
  { text: "For" },
  { text: "God", blank: { revealed: false } },
  { text: "so" },
  { text: "loved", blank: { revealed: true } },
];

function readyProps(overrides: PageProps = {}): PageProps {
  return {
    state: "ready",
    reference: "John 3:16",
    roundIndex: 1,
    roundCount: 3,
    words: WORDS,
    isFinalRound: false,
    onBack: () => {
      /* noop */
    },
    onBlankReveal: (_i: number) => {
      /* noop */
    },
    onAdvance: () => {
      /* noop */
    },
    ...overrides,
  };
}

test("the not-found branch renders the missing-verse line and a Back button", async () => {
  const MemorizationSessionPage = await loadPage();
  let backs = 0;
  const tree = MemorizationSessionPage({
    state: "not-found",
    onBack: () => {
      backs += 1;
    },
  });
  const notFoundChildren = screenChildren(tree);
  const line = at(notFoundChildren, 0);
  const back = at(notFoundChildren, 1);
  assert.equal(line.type, Text);
  assert.equal(line.props.children, "Verse not found.", "the missing-verse line matches the app's");
  assert.equal(back.type, Button);
  assert.equal(back.props.children, "Back");
  (back.props.onPress as () => void)();
  assert.equal(backs, 1, "the not-found Back button fires onBack");
});

test("the drill chrome renders in order: BackLink, heading, hint, dots, card", async () => {
  const MemorizationSessionPage = await loadPage();
  let backs = 0;
  const onBack = () => {
    backs += 1;
  };
  const tree = MemorizationSessionPage(readyProps({ onBack }));
  const children = screenChildren(tree);
  const backLink = at(children, 0);
  const heading = at(children, 1);
  const hint = at(children, 2);
  const dots = at(children, 3);
  const card = at(children, 4);
  assert.equal(backLink.type, BackLink, "Back is the shared BackLink (#95)");
  assert.equal(backLink.props.onPress, onBack, "BackLink reports through onBack, not an href");
  assert.equal(backLink.props.href, undefined);
  backLink.props.onPress();
  assert.equal(backs, 1);
  assert.equal(heading.type, Text);
  assert.equal(heading.props.variant, "heading");
  assert.equal(heading.props.children, "John 3:16", "the reference is the heading");
  assert.equal(hint.type, Text);
  assert.equal(hint.props.variant, "hint");
  assert.equal(
    textOf(hint),
    "Round 2 of 3 — tap a blank to peek at the word.",
    "the round hint is composed from the round view-model, as the app's",
  );
  assert.equal(dots.type, StepDots, "the dots are the round indicator");
  assert.equal(dots.props.count, 3);
  assert.equal(dots.props.activeIndex, 1);
  assert.equal(card.type, Card, "the passage renders in a Card, after the indicator");
});

test("the passage renders as VerseText, blanks as BlankWord reporting their word index", async () => {
  const MemorizationSessionPage = await loadPage();
  const revealed: number[] = [];
  const tree = MemorizationSessionPage(
    readyProps({
      onBlankReveal: (i: number) => {
        revealed.push(i);
      },
    }),
  );
  const card = at(screenChildren(tree), 4);
  const verseText = card.props.children as TestElement;
  assert.equal(verseText.type, VerseText, "the passage renders in VerseText");
  const wordEls = childElements(verseText);
  assert.equal(wordEls.length, WORDS.length);
  for (const el of wordEls) assert.equal(el.type, Text, "each word renders as verse text");
  assert.equal(textOf(at(wordEls, 0)), "For ", "a plain word renders its text");
  const firstBlank = at(childElements(at(wordEls, 1)), 0);
  assert.equal(firstBlank.type, BlankWord, "a blanked word renders via BlankWord");
  assert.equal(firstBlank.props.word, "God", "a blank carries its word");
  assert.equal(firstBlank.props.revealed, false, "the revealed flag crosses from props");
  assert.equal(firstBlank.props.index, 0, "the first blank's ordinal among the round's blanks");
  assert.equal(firstBlank.props.total, 2, "BlankWord numbers blanks against the round's total");
  (firstBlank.props.onReveal as () => void)();
  assert.deepEqual(revealed, [1], "a blank press reports the word's index in the words array");
  const secondBlank = at(childElements(at(wordEls, 3)), 0);
  assert.equal(secondBlank.type, BlankWord);
  assert.equal(secondBlank.props.revealed, true);
  assert.equal(secondBlank.props.index, 1, "the second blank's ordinal");
  (secondBlank.props.onReveal as () => void)();
  assert.deepEqual(revealed, [1, 3]);
});

test("feedback renders as the warning alert only when present; advance label switches on the final round", async () => {
  const MemorizationSessionPage = await loadPage();
  let advances = 0;
  const onAdvance = () => {
    advances += 1;
  };
  const withFeedback = screenChildren(
    MemorizationSessionPage(readyProps({ feedback: "Not quite — try again.", onAdvance })),
  );
  const alert = at(withFeedback, 5);
  assert.equal(alert.type, Alert);
  assert.equal(alert.props.severity, "warning");
  assert.equal(alert.props.children, "Not quite — try again.");
  const advance = at(withFeedback, 6);
  assert.equal(advance.type, Button);
  assert.equal(advance.props.children, "Next round");
  assert.equal(advance.props.variant, "primary", "an ordinary round keeps the primary variant");
  (advance.props.onPress as () => void)();
  assert.equal(advances, 1, "advance fires onAdvance");

  const withoutFeedback = screenChildren(MemorizationSessionPage(readyProps({})));
  assert.equal(withoutFeedback[5], null, "no feedback renders no alert");
  const final = screenChildren(MemorizationSessionPage(readyProps({ isFinalRound: true })));
  assert.equal(
    at(final, 6).props.children,
    "Finish — mark memorized",
    "the advance label switches on the final round, as the app's does",
  );
  assert.equal(
    at(final, 6).props.variant,
    "accent",
    "the final round's completion action takes the accent (mastery) variant (#850)",
  );
});

test("the rendered tree has no demo inventions, loading state, or text entry", async () => {
  const MemorizationSessionPage = await loadPage();
  const tree = MemorizationSessionPage(readyProps({ feedback: "retry" }));
  const types: string[] = [];
  const labels: string[] = [];
  collectTree(tree, types, labels);
  for (const banned of ["ProgressBar", "Spinner", "TextField", "TextInput", "FlatList"]) {
    assert.ok(!types.includes(banned), `the drill must not render a ${banned}`);
  }
  assert.ok(!labels.includes("End session"), "there is no end-session action");
});
