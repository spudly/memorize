import type { Meta, StoryObj } from "@storybook/react";

import { MemorizeSettingsPage } from "./MemorizeSettingsPage";

/**
 * Stories for the real MemorizeSettingsPage component
 * (#127), migrated with the page under memorize #183
 * (DS #1137) into @emindray/client (memorize #190) — not a
 * made-up page composition: this renders the same component
 * the Memorize app will consume. The page renders only its
 * "Settings" heading — the Google Drive sync section was
 * removed entirely in #424 when Stephen removed Drive sync
 * from Memorize, and the API key section was removed
 * entirely in #439 when Stephen ruled Memorize search is
 * server-key-only on every platform. With both sections
 * gone the page has a single display state.
 *
 * The DS original passed a footer fixture to the page's
 * BigFooterShell; the host copy drops the shell and the
 * footer prop (see the component header), so the story
 * passes no footer.
 *
 * The frame matches the other page stories: a phone viewport
 * (430×844) by default, so Chromatic screenshots are deterministic
 * and the fixed shell bounds the way it does on device. Theme
 * pinned to Quiet Dawn, Memorize's brand, like Pages/Memorize.
 */
const meta: Meta<typeof MemorizeSettingsPage> = {
  title: "Pages/MemorizeSettingsPage",
  component: MemorizeSettingsPage,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof MemorizeSettingsPage>;

// The page's only state: the heading in the shared shell.
export const Default: Story = {
  render: () => (
    <>
      <MemorizeSettingsPage />
    </>
  ),
};
