import { createEmptyAppData, type AppData, type MemorizedVerse } from "@emindray/types";

import { buildDataExport, serializeDataExport } from "./dataExport";

const EXPORTED_AT = new Date("2026-12-08T12:00:00.000Z");

const VERSE: MemorizedVerse = {
  verse: { id: "ether-12-27", reference: "Ether 12:27", text: "weak things become strong" },
  status: "learning",
  addedAt: "2026-12-01T00:00:00.000Z",
  drillRound: 0,
  drillPeeks: 0,
  reviewsCompleted: 0,
  updatedAt: "2026-12-01T00:00:00.000Z",
};

function dataWith(overrides: Partial<AppData> = {}): AppData {
  return {
    ...createEmptyAppData(),
    verses: [VERSE],
    deletedVerses: [{ verseId: "alma-32-21", deletedAt: "2026-12-02T00:00:00.000Z" }],
    updatedAt: "2026-12-03T00:00:00.000Z",
    ...overrides,
  };
}

describe("buildDataExport (#149 T4)", () => {
  test("includes the user's verses, tombstones, and settings", () => {
    const payload = buildDataExport(dataWith(), EXPORTED_AT);
    expect(payload.version).toBe(1);
    expect(payload.exportedAt).toBe("2026-12-08T12:00:00.000Z");
    expect(payload.updatedAt).toBe("2026-12-03T00:00:00.000Z");
    expect(payload.verses).toEqual([VERSE]);
    expect(payload.deletedVerses).toEqual([
      { verseId: "alma-32-21", deletedAt: "2026-12-02T00:00:00.000Z" },
    ]);
    expect(payload.settings).toEqual({
      gospelEngineBaseUrl: "https://engine.ibeco.me",
    });
  });

  test("defaults deletedVerses to an empty list for pre-T3 blobs", () => {
    const legacy = dataWith();
    delete legacy.deletedVerses;
    expect(buildDataExport(legacy, EXPORTED_AT).deletedVerses).toEqual([]);
  });

  test("never includes secrets or other extra fields present on the runtime object", () => {
    // Simulate a blob/object carrying fields the export must not
    // leak: a legacy API key, an auth token, a password — none of
    // these are part of AppData, and the builder picks fields
    // explicitly, so none may appear in the payload.
    const tainted = {
      ...dataWith(),
      apiKey: "secret-api-key",
      accessToken: "secret-access-token",
      settings: {
        gospelEngineBaseUrl: "https://engine.ibeco.me",
        apiKey: "secret-settings-key",
      },
    } as unknown as AppData;
    const payload = buildDataExport(tainted, EXPORTED_AT);
    const serialized = serializeDataExport(tainted, EXPORTED_AT);
    expect(Object.keys(payload).sort()).toEqual([
      "deletedVerses",
      "exportedAt",
      "settings",
      "updatedAt",
      "verses",
      "version",
    ]);
    expect(Object.keys(payload.settings)).toEqual(["gospelEngineBaseUrl"]);
    expect(serialized).not.toContain("secret-api-key");
    expect(serialized).not.toContain("secret-access-token");
    expect(serialized).not.toContain("secret-settings-key");
    expect(serialized).not.toContain("apiKey");
    expect(serialized).not.toContain("accessToken");
  });

  test("serializeDataExport produces parseable JSON of the same payload", () => {
    const data = dataWith();
    expect(JSON.parse(serializeDataExport(data, EXPORTED_AT))).toEqual(
      buildDataExport(data, EXPORTED_AT),
    );
  });
});
