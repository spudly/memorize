/**
 * Native DrillScreen tests (#49), in the app package's Jest
 * style: a missing verse renders the shared session page as
 * not-found, and a present verse renders it ready with the
 * session words for the entry's round, whose blank-reveal and
 * advance callbacks persist progress through the store. The
 * session page and Lingui are mocked, and React's hooks are
 * stubbed so the screen can be called outside a renderer.
 */
import { BLANK_FRACTIONS, type MemorizeStore } from "@emindray/client";
import { MemorizationSessionPage } from "@emindray/client/MemorizationSessionPage";
import type { ReactElement } from "react";

import DrillScreen from "./DrillScreen";

jest.mock("@emindray/client/MemorizationSessionPage", () => {
  function MockMemorizationSessionPage(): null {
    return null;
  }
  return { __esModule: true, MemorizationSessionPage: MockMemorizationSessionPage };
});

jest.mock("@lingui/react", () => ({
  useLingui: () => ({
    i18n: {
      _: (descriptor: { message: string }) => descriptor.message,
    },
  }),
}));

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return {
    ...actual,
    useState: (initial: unknown) => [initial, jest.fn()],
    useMemo: (factory: () => unknown) => factory(),
    useEffect: (effect: () => (() => void) | undefined) => {
      effect();
    },
    useRef: (initial: unknown) => ({ current: initial }),
  };
});

const TEXT = "For God so loved the world that he gave his Son";

function storeDouble(
  options: { drillRound?: number; drillPeeks?: number; withVerse?: boolean } = {},
) {
  const setDrillProgress = jest.fn(() => Promise.resolve());
  const completeDrill = jest.fn(() => Promise.resolve());
  const verses =
    options.withVerse === false
      ? []
      : [
          {
            verse: { id: "john-3-16", reference: "John 3:16", text: TEXT },
            status: "learning",
            addedAt: "2026-11-01T00:00:00.000Z",
            drillRound: options.drillRound ?? 1,
            drillPeeks: options.drillPeeks ?? 0,
            reviewsCompleted: 0,
          },
        ];
  const store = {
    getState: () => ({ data: { verses, settings: {}, updatedAt: "" } }),
    actions: { setDrillProgress, completeDrill },
  } as unknown as MemorizeStore;
  return { store, setDrillProgress, completeDrill };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("DrillScreen", () => {
  type PageProps = {
    state: string;
    reference?: string;
    roundIndex?: number;
    roundCount?: number;
    words?: { text: string; blank?: { revealed: boolean } }[];
    feedback?: string | null;
    isFinalRound?: boolean;
    onBack: () => void;
    onBlankReveal?: (index: number) => void;
    onAdvance?: () => void;
  };

  const renderScreen = DrillScreen as unknown as (props: {
    store: MemorizeStore;
    verseId: string;
    onBack: () => void;
  }) => ReactElement<PageProps>;

  it("renders the session page as not-found for a missing verse", () => {
    const { store } = storeDouble({ withVerse: false });
    const onBack = jest.fn();
    const tree = renderScreen({ store, verseId: "john-3-16", onBack });
    expect(tree.type).toBe(MemorizationSessionPage);
    expect(tree.props.state).toBe("not-found");
    expect(tree.props.onBack).toBe(onBack);
  });

  it("renders the session page ready with the entry's round and blanked words", () => {
    const { store } = storeDouble({ drillRound: 1 });
    const tree = renderScreen({ store, verseId: "john-3-16", onBack: jest.fn() });
    expect(tree.type).toBe(MemorizationSessionPage);
    expect(tree.props.state).toBe("ready");
    expect(tree.props.reference).toBe("John 3:16");
    expect(tree.props.roundIndex).toBe(1);
    expect(tree.props.roundCount).toBe(BLANK_FRACTIONS.length);
    expect(tree.props.isFinalRound).toBe(false);
    expect(tree.props.feedback).toBeNull();
    const words = tree.props.words ?? [];
    expect(words.map((word) => word.text)).toEqual(TEXT.split(" "));
    // Round 1 blanks 20% of the ten words: exactly two blanks,
    // none of them revealed yet.
    const blanks = words.filter((word) => word.blank);
    expect(blanks).toHaveLength(2);
    expect(blanks.every((word) => word.blank?.revealed === false)).toBe(true);
  });

  it("revealing a blank persists the incremented peek count for the round", async () => {
    const { store, setDrillProgress } = storeDouble({ drillRound: 1, drillPeeks: 0 });
    const tree = renderScreen({ store, verseId: "john-3-16", onBack: jest.fn() });
    tree.props.onBlankReveal?.(3);
    await flush();
    expect(setDrillProgress).toHaveBeenCalledWith("john-3-16", 1, 1);
  });

  it("advancing a passed round persists the next round with peeks reset", async () => {
    const { store, setDrillProgress } = storeDouble({ drillRound: 1, drillPeeks: 0 });
    const tree = renderScreen({ store, verseId: "john-3-16", onBack: jest.fn() });
    tree.props.onAdvance?.();
    await flush();
    expect(setDrillProgress).toHaveBeenCalledWith("john-3-16", 2, 0);
  });
});
