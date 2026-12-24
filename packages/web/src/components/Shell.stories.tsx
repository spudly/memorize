import { Suspense } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import { Text } from "@spudly/ui/widgets";
import type { MemorizeStore, ScriptureDataSource } from "@emindray/client";

import { i18n } from "../locales/i18n";

import Shell from "./Shell";

/**
 * Stories for Shell (#211 tranche 25) — the shell subtree
 * (#199): the client's AppShellPage with the four tabs,
 * header actions and footer built from the auth state.
 * Its deterministic state in Storybook's unconfigured
 * build is signed out and settled — the auth context
 * defaults to the app auth store — so the header carries
 * the sign-in / create-account actions and the footer's
 * Account column links to the auth paths, the states the
 * shell's own tests pin. The non-landing tabs are
 * code-split (memorize#54), so the stories wrap the shell
 * in the Suspense boundary the lazy views need. The
 * store and data source are fixture doubles in the shape
 * of the shell's own tests, and the shell renders inside
 * the same I18nProvider App mounts, because the verses
 * tab composes copy through Lingui. The passage is a
 * short placeholder composed for these stories, not
 * scripture — verse text is user content in the app.
 */
const meta: Meta<typeof Shell> = {
  title: "Host/Shell",
  component: Shell,
};

export default meta;
type Story = StoryObj<typeof Shell>;

const noop = () => {
  /* noop */
};

const storeDouble: MemorizeStore = {
  getState: () => ({
    data: {
      verses: [
        {
          verse: {
            id: "practice-passage-1",
            reference: "Practice Passage 1",
            text: "The old lighthouse keeper climbed the spiral stairs each evening.",
          },
          status: "learning",
          addedAt: "2026-11-01T00:00:00.000Z",
          drillRound: 2,
          drillPeeks: 0,
          reviewsCompleted: 1,
          nextReviewAt: "2026-11-08T00:00:00.000Z",
        },
      ],
    },
  }),
  actions: {
    removeVerse: () => Promise.resolve(),
  },
} as unknown as MemorizeStore;

const emptyDataSource = {
  search: () => Promise.resolve([]),
} as unknown as ScriptureDataSource;

function ShellStory({ tab }: { tab: "verses" | "settings" }) {
  return (
    <I18nProvider i18n={i18n}>
      <Suspense fallback={<Text>{"Loading…"}</Text>}>
        <Shell
          store={storeDouble}
          dataSource={emptyDataSource}
          syncController={null}
          tab={tab}
          drillingId={null}
          authRoute={null}
          onOpenTab={noop}
          onOpenAuth={noop}
          onCloseDrill={noop}
        />
      </Suspense>
    </I18nProvider>
  );
}

/** The landing tab: the verses list inside the signed-out shell chrome. */
export const VersesTabActive: Story = {
  render: () => <ShellStory tab="verses" />,
};

/** The settings tab: the code-split settings composition inside the same shell chrome. */
export const SettingsTabActive: Story = {
  render: () => <ShellStory tab="settings" />,
};
