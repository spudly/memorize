/**
 * Native tamaguiConfig tests, in the app package's Jest style:
 * the module creates the app's Tamagui config exactly once,
 * through the DS factory with the memorize theme, and exports
 * the factory's result as appTamaguiConfig — the single config
 * creation per app entry the module's header requires. The DS
 * surface is mocked.
 */
import { memorizeTheme } from "@spudly/ui/themes";
import { createTamaguiConfig } from "@spudly/ui/tamagui.config";

import { appTamaguiConfig } from "./tamaguiConfig";

jest.mock("@spudly/ui/themes", () => {
  const theme = { name: "memorize-theme-double" };
  return {
    __esModule: true,
    memorizeTheme: theme,
  };
});

jest.mock("@spudly/ui/tamagui.config", () => {
  return {
    __esModule: true,
    createTamaguiConfig: jest.fn((theme: unknown) => ({ theme })),
  };
});

const mockCreateTamaguiConfig = createTamaguiConfig as jest.Mock;

describe("tamaguiConfig", () => {
  it("creates the exported config through the DS factory with the memorize theme", () => {
    expect(mockCreateTamaguiConfig).toHaveBeenCalledTimes(1);
    expect(mockCreateTamaguiConfig).toHaveBeenCalledWith(memorizeTheme);
  });

  it("exports exactly the factory's result", () => {
    const created = mockCreateTamaguiConfig.mock.results[0]?.value as unknown;
    expect(appTamaguiConfig).toBe(created);
    expect(appTamaguiConfig).toEqual({ theme: memorizeTheme });
  });
});
