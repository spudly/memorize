/**
 * en-XA pseudo-locale catalog tests for the native host, in the
 * app package's Jest style (mirroring the web host's en-XA suite):
 * the compiled pseudo-locale catalog is present, every entry is a
 * non-empty message list, and the strings are actually
 * pseudo-localized rather than copies of the source text.
 */
import { messages } from "./en-XA";

describe("en-XA catalog", () => {
  it("is non-empty", () => {
    expect(Object.keys(messages).length).toBeGreaterThan(0);
  });

  it("pseudo-localizes the core strings instead of copying en-US", () => {
    expect(messages["app.title"]).not.toEqual(["Emindray"]);
    expect(messages["tab.search"]).not.toEqual(["Search"]);
    expect(messages["tab.settings"]).not.toEqual(["Settings"]);
  });

  it("every entry is a non-empty list of valid message parts", () => {
    const entries = Object.entries(messages);
    expect(entries.length).toBeGreaterThan(0);
    for (const [id, value] of entries) assertMessageParts(value, id);
  });
});

function assertMessageParts(parts: unknown, id: string): void {
  expect(Array.isArray(parts)).toBe(true);
  const list = parts as unknown[];
  expect(list.length).toBeGreaterThan(0);
  for (const part of list) {
    if (typeof part === "string") {
      expect(part).not.toBe("");
    } else {
      // Compiled Lingui entries carry placeholders and plurals as element
      // arrays, not plain strings — validate their shape recursively.
      expect(Array.isArray(part)).toBe(true);
      const element = part as unknown[];
      expect(typeof element[0]).toBe("string");
      for (const piece of element.slice(1)) {
        if (typeof piece === "string") continue;
        expect(piece !== null && typeof piece === "object" && !Array.isArray(piece)).toBe(true);
        for (const option of Object.values(piece as Record<string, unknown>)) {
          assertMessageParts(option, id);
        }
      }
    }
  }
}
