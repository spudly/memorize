import { FlatList, Platform, View } from "./reactNativeStub";

describe("reactNativeStub", () => {
  test("FlatList and View render nothing, whatever their props", () => {
    expect(FlatList({})).toBeNull();
    expect(FlatList({ data: [1, 2, 3] })).toBeNull();
    expect(View({})).toBeNull();
    expect(View({ children: "hello" })).toBeNull();
  });

  test("Platform reports the web side of every platform split", () => {
    expect(Platform).toEqual({ OS: "web" });
  });
});
