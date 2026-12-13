import { navItemIconFor, navItemIconsByType } from "./tabIconsById";

describe("navItemIconsByType", () => {
  test("maps every nav-item type to the glyph carrying its own name", () => {
    expect(navItemIconsByType).toEqual({
      add: "add",
      admin: "admin",
      feedback: "feedback",
      home: "home",
      meals: "meals",
      profile: "profile",
      recipes: "recipes",
      shared: "shared",
      tags: "tags",
    });
  });
});

describe("navItemIconFor", () => {
  test("an explicit type wins over the id lookup", () => {
    expect(navItemIconFor({ id: "home", type: "recipes" })).toBe("recipes");
    expect(navItemIconFor({ id: "anything", type: "admin" })).toBe("admin");
  });

  test("falls back to the legacy id lookup when no type is given", () => {
    expect(navItemIconFor({ id: "meals" })).toBe("meals");
    expect(navItemIconFor({ id: "profile" })).toBe("profile");
  });

  test("returns undefined for an item naming no known type", () => {
    expect(navItemIconFor({ id: "verses" })).toBeUndefined();
    expect(navItemIconFor({ id: "" })).toBeUndefined();
  });
});
