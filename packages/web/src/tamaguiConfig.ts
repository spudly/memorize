import { memorizeTheme } from "@spudly/ui/themes";
import { createTamaguiConfig } from "@spudly/ui/tamagui.config";

/**
 * The web app's Tamagui config — created here via the DS factory, NOT imported prebuilt
 * from @spudly/ui. Tamagui v3 resolves against the single most recent `createTamagui()`
 * config (the provider's `config` prop does not install one); @spudly/ui creates several
 * at module scope, so a prebuilt import let the last one win and apps rendered the wrong
 * brand (spudly/eciperay#149). This module evaluates last, so keep exactly one config
 * creation per app entry, in app-owned code. Mirrors packages/app/src/tamaguiConfig.ts.
 */
export const webTamaguiConfig = createTamaguiConfig(memorizeTheme);
