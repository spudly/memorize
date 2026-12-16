/**
 * Native VersesScreen tests, in the app package's Jest style:
 * the screen renders the client MyVersesPage with the store's
 * verses mapped through the verses page model, and the page's
 * remove callback removes the verse through the store's handled
 * action — a rejected removal is swallowed because the removal
 * is applied in memory before persistence and this surface has
 * no error channel for a failed save. The client page is
 * mocked; the page model runs for real.
 */
import type { MemorizeStore } from "@emindray/client";
import { MyVersesPage } from "@emindray/client/MyVersesPage";
import type { MemorizedVerse } from "@emindray/types";
import type { ReactElement } from "react";

import VersesScreen from "./VersesScreen";

jest.mock("@emindray/client/MyVersesPage", () => {
  function MockMyVersesPage(): null {
    return null;
  }
  return { __esModule: true, MyVersesPage: MockMyVersesPage };
});

type PageProps = {
  verses?: unknown;
  onRemoveVerse?: (id: string) => void;
};

const renderScreen = VersesScreen as unknown as (props: {
  store: MemorizeStore;
}) => ReactElement<PageProps>;

const VERSES: MemorizedVerse[] = [
  {
    verse: {
      id: "ether-12-27",
      reference: "Ether 12:27",
      text: "And if men come unto me I will show unto them their weakness.",
    },
    status: "learning",
    addedAt: "2026-10-01T12:00:00.000Z",
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
  },
  {
    verse: {
      id: "moroni-10-4",
      reference: "Moroni 10:4",
      text: "And when ye shall receive these things, I would exhort you",
    },
    status: "memorized",
    addedAt: "2026-10-02T12:00:00.000Z",
    drillRound: 3,
    drillPeeks: 1,
    reviewsCompleted: 5,
  },
];

function storeDouble(verses: readonly MemorizedVerse[]) {
  const removeVerse = jest.fn(() => Promise.resolve());
  const store = {
    getState: () => ({ data: { verses } }),
    actions: { removeVerse },
  } as unknown as MemorizeStore;
  return { store, removeVerse };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("VersesScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the verses page with the store's verses mapped to page items", () => {
    const { store } = storeDouble(VERSES);
    const tree = renderScreen({ store });
    expect(tree.type).toBe(MyVersesPage);
    expect(tree.props.verses).toEqual([
      {
        id: "ether-12-27",
        drillHref: "emindray://drill/ether-12-27",
        reference: "Ether 12:27",
        text: "And if men come unto me I will show unto them their weakness.",
        status: "learning",
      },
      {
        id: "moroni-10-4",
        drillHref: "emindray://drill/moroni-10-4",
        reference: "Moroni 10:4",
        text: "And when ye shall receive these things, I would exhort you",
        status: "memorized",
      },
    ]);
    expect(tree.props.onRemoveVerse).toEqual(expect.any(Function));
  });

  it("renders the verses page with an empty list when the store holds no verses", () => {
    const { store } = storeDouble([]);
    const tree = renderScreen({ store });
    expect(tree.type).toBe(MyVersesPage);
    expect(tree.props.verses).toEqual([]);
  });

  it("the page's remove callback removes the verse through the store action", async () => {
    const { store, removeVerse } = storeDouble(VERSES);
    const tree = renderScreen({ store });
    tree.props.onRemoveVerse?.("ether-12-27");
    await flush();
    expect(removeVerse).toHaveBeenCalledTimes(1);
    expect(removeVerse).toHaveBeenCalledWith("ether-12-27");
  });

  it("a rejected removal is swallowed — this surface has no error channel for a failed save", async () => {
    const { store, removeVerse } = storeDouble(VERSES);
    removeVerse.mockRejectedValue(new Error("save failed"));
    const tree = renderScreen({ store });
    expect(() => {
      tree.props.onRemoveVerse?.("moroni-10-4");
    }).not.toThrow();
    await flush();
    expect(removeVerse).toHaveBeenCalledWith("moroni-10-4");
  });
});
