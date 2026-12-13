import { drillIdFromUrl, routeDrillUrl } from "./drillLink";

describe("drillIdFromUrl", () => {
  test("reads the verse id from a canonical emindray drill link", () => {
    expect(drillIdFromUrl("emindray://drill/john-3-16")).toBe("john-3-16");
    expect(drillIdFromUrl("emindray://drill/john-3-16/")).toBe("john-3-16");
  });

  test("still accepts the pre-rename memorize scheme", () => {
    expect(drillIdFromUrl("memorize://drill/ether-12-27")).toBe("ether-12-27");
  });

  test("decodes a percent-encoded verse id", () => {
    expect(drillIdFromUrl("emindray://drill/john%203%3A16")).toBe("john 3:16");
  });

  test("returns the raw id when it is not valid percent-encoding", () => {
    expect(drillIdFromUrl("emindray://drill/%E0%A4%A")).toBe("%E0%A4%A");
  });

  test("returns null for every other URL", () => {
    expect(drillIdFromUrl("emindray://verses")).toBeNull();
    expect(drillIdFromUrl("emindray://drill/")).toBeNull();
    expect(drillIdFromUrl("emindray://drill/john-3-16/extra")).toBeNull();
    expect(drillIdFromUrl("emindray://drill/john-3-16?from=share")).toBeNull();
    expect(drillIdFromUrl("https://example.com/drill/john-3-16")).toBeNull();
    expect(drillIdFromUrl("")).toBeNull();
  });
});

describe("routeDrillUrl", () => {
  test("opens the drill for a drill link, with the decoded id", () => {
    const opened: string[] = [];
    routeDrillUrl("emindray://drill/john%203%3A16", (verseId) => {
      opened.push(verseId);
    });
    expect(opened).toEqual(["john 3:16"]);
  });

  test("ignores missing and non-drill URLs", () => {
    const opened: string[] = [];
    const openDrill = (verseId: string): void => {
      opened.push(verseId);
    };
    routeDrillUrl(null, openDrill);
    routeDrillUrl(undefined, openDrill);
    routeDrillUrl("", openDrill);
    routeDrillUrl("emindray://sign-in", openDrill);
    expect(opened).toEqual([]);
  });
});
