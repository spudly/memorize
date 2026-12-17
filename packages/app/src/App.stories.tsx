import type { Meta, StoryObj } from "@storybook/react";

import App from "./App";

/**
 * Stories for App (#211 tranche 26) — the native host's
 * composition root. Tranches 20–25 skipped both App.tsx
 * entries while other modules remained: a composition
 * root has no props, and every surface it renders after
 * readiness is driven by device side effects (font
 * loading, the AsyncStorage-backed store's readiness,
 * deep-link routing), so its constituent surfaces are
 * storied individually (the screens, AuthSurface, and
 * shellTabs). This final tranche has no next eligible
 * module to take its place — the two App.tsx entries
 * are the last gaps — so this story covers the one
 * deterministic state the root itself owns: the loading
 * gate. Until fonts, the store, and the locale are all
 * ready, App renders a large spinner centred inside its
 * own I18nProvider and Tamagui provider. The ready shell
 * is effect-driven and needs the live store and linking
 * channel, so it is not a story; the screens' own
 * stories cover the settled surfaces. These render in
 * the app's on-device Storybook (#180), like the other
 * native-host stories.
 */
const meta: Meta<typeof App> = {
  title: "Host/App",
  component: App,
};

export default meta;
type Story = StoryObj<typeof App>;

/** The loading gate: the centred spinner App renders until fonts, store, and locale are ready. */
export const LoadingGate: Story = {
  render: () => <App />,
};
