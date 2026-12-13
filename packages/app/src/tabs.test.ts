import { isTab } from "./tabs";

describe("isTab", () => {
  test("accepts every tab id the native shell hosts", () => {
    expect(isTab("verses")).toBe(true);
    expect(isTab("search")).toBe(true);
    expect(isTab("review")).toBe(true);
    expect(isTab("settings")).toBe(true);
  });

  test("rejects ids that name no tab", () => {
    expect(isTab("drill")).toBe(false);
    expect(isTab("")).toBe(false);
    expect(isTab("Verses")).toBe(false);
    expect(isTab(" verses")).toBe(false);
    expect(isTab("settings ")).toBe(false);
  });
});
