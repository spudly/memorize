/**
 * Native ExportSection tests, in the app package's Jest style:
 * the section renders its title, description, and export action
 * with no error at first; pressing the action shares the store's
 * serialized data export, and a rejected share surfaces the
 * failure message through the error state. React Native's
 * primitives and Share are mocked, and React's useState is
 * stubbed so the section can be called outside a renderer.
 */
import { serializeDataExport, type MemorizeStore } from "@emindray/client";
import type { ReactElement } from "react";
import * as React from "react";
import * as ReactNative from "react-native";
import { Pressable, Text, View } from "react-native";

import ExportSection from "./ExportSection";

jest.mock("react-native", () => {
  function MockView(): null {
    return null;
  }
  function MockText(): null {
    return null;
  }
  function MockPressable(): null {
    return null;
  }
  const shareMock = jest.fn();
  return {
    __esModule: true,
    View: MockView,
    Text: MockText,
    Pressable: MockPressable,
    Share: { share: shareMock },
    __shareMock: shareMock,
  };
});

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  const setters: jest.Mock[] = [];
  return {
    ...actual,
    useState: (initial: unknown) => {
      const setter = jest.fn();
      setters.push(setter);
      return [initial, setter];
    },
    __setters: setters,
  };
});

type SectionProps = {
  children?: unknown;
  accessibilityLabel?: string;
  accessibilityRole?: string;
  onPress?: () => void;
};

type SharePayload = { title: string; message: string };

const mockShare = (ReactNative as unknown as { __shareMock: jest.Mock }).__shareMock as jest.Mock<
  Promise<{ action: string }>,
  [SharePayload]
>;
const setters = (React as unknown as { __setters: jest.Mock[] }).__setters;

const renderSection = ExportSection as unknown as (props: {
  store: MemorizeStore;
}) => ReactElement<SectionProps>;

function storeDouble() {
  const data = {
    verses: [
      {
        verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world" },
        status: "learning",
        addedAt: "2026-11-01T00:00:00.000Z",
        drillRound: 0,
        drillPeeks: 0,
        reviewsCompleted: 0,
      },
    ],
    settings: {},
    updatedAt: "2026-11-01T00:00:00.000Z",
  };
  const store = {
    getState: () => ({ data }),
  } as unknown as MemorizeStore;
  return { store, data };
}

function childElements(tree: ReactElement<SectionProps>): ReactElement<SectionProps>[] {
  const children = tree.props.children;
  const list = Array.isArray(children) ? children : [children];
  return list.filter(
    (child): child is ReactElement<SectionProps> => typeof child === "object" && child !== null,
  );
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("ExportSection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setters.length = 0;
  });

  it("renders the title, description, and export action with no error", () => {
    const { store } = storeDouble();
    const tree = renderSection({ store });
    expect(tree.type).toBe(View);
    const elements = childElements(tree);
    const texts = elements.filter((element) => element.type === Text);
    expect(texts.map((element) => element.props.children)).toEqual([
      "Your data",
      "Save a copy of your verses and settings as JSON.",
    ]);
    const pressable = elements.find((element) => element.type === Pressable);
    expect(pressable?.props.accessibilityLabel).toBe("Export my data");
    expect(pressable?.props.accessibilityRole).toBe("button");
    expect(pressable?.props.children).toBeDefined();
  });

  it("pressing the action shares the serialized data export and clears any error", async () => {
    mockShare.mockResolvedValue({ action: "sharedAction" });
    const { store, data } = storeDouble();
    const tree = renderSection({ store });
    const pressable = childElements(tree).find((element) => element.type === Pressable);
    pressable?.props.onPress?.();
    await flush();
    expect(mockShare).toHaveBeenCalledTimes(1);
    const firstCall = mockShare.mock.calls[0];
    expect(firstCall).toHaveLength(1);
    const payload = firstCall?.[0];
    expect(payload?.title).toBe("Your data");
    expect(payload?.message).toContain("John 3:16");
    const parsed = JSON.parse(payload?.message ?? "{}") as {
      verses: { verse: { reference: string } }[];
    };
    // The shared payload is the client's serialized export of the
    // store's data (its exportedAt stamp is generated per call).
    expect(parsed.verses[0]?.verse.reference).toBe("John 3:16");
    expect(payload?.message.length).toBe(serializeDataExport(data).length);
    expect(setters.at(-1)).toHaveBeenCalledWith(null);
  });

  it("a rejected share surfaces the failure message through the error state", async () => {
    mockShare.mockRejectedValue(new Error("share unavailable"));
    const { store } = storeDouble();
    const tree = renderSection({ store });
    const pressable = childElements(tree).find((element) => element.type === Pressable);
    pressable?.props.onPress?.();
    await flush();
    expect(setters.at(-1)).toHaveBeenCalledWith("Couldn't export your data. Try again.");
  });
});
