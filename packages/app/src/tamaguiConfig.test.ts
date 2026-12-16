/**
 * Native tamaguiConfig tests, in the app package's Jest style:
 * the module creates the app's Tamagui config exactly once,
 * through the DS factory with the memorize theme, and exports
 * the factory's result as appTamaguiConfig — the single config
 * creation per app entry the module's header requires. The DS
 * surface is mocked.
 */
import { createTamaguiConfig, memorizeTheme } from "@spudly/ui";

import { appTamaguiConfig } from "./tamaguiConfig";

jest.mock("@spudly/ui", () => {
  const theme = { name: "memorize-theme-double" };
  const config = { theme };
  return {
    __esModule: true,
    memorizeTheme: theme,
    createTamaguiConfig: jest.fn(() => config),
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
