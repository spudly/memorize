import type { Meta, StoryObj } from "@storybook/react";

import App from "./App";

/**
 * Stories for App (#211 tranche 26) — the web host's
 * composition root. Tranches 20–25 skipped both App.tsx
 * entries while other modules remained: a composition
 * root has no props, and every surface it renders after
 * readiness is driven by side effects (store creation
 * and readiness, location-based routing), so its
 * constituent surfaces are storied individually (Shell,
 * the tabs, the auth views, and the legal pages). This
 * final tranche has no next eligible module to take its
 * place — the two App.tsx entries are the last gaps —
 * so this story covers the one deterministic state the
 * root itself owns: the loading gate. Before the store
 * is ready, App renders the large spinner labelled
 * "Loading Emindray" with that same text, inside the
 * I18nProvider and the Tamagui provider on the web
 * config — exactly the surface App's own composition
 * tests pin from a server render. The ready shell is
 * effect-driven and needs the live store and location,
 * so it is not a story; the shell's own stories cover
 * the settled signed-out chrome.
 */
const meta: Meta<typeof App> = {
  title: "Host/App",
  component: App,
};

export default meta;
type Story = StoryObj<typeof App>;

/** The loading gate: the labelled spinner App renders before the store is ready. */
export const LoadingGate: Story = {
  render: () => <App />,
};
