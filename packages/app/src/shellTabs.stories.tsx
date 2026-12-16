import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import { VoiceProvider } from "@spudly/ui";
import { AppShellPage } from "@emindray/client/AppShellPage";
import {
  emindrayVoice,
  type MemorizeStore,
  type ScriptureDataSource,
  type SyncController,
} from "@emindray/client";

import { AuthProvider } from "./auth/AuthProvider";
import { i18n } from "./locales/i18n";
import { shellTabs } from "./shellTabs";

/**
 * Stories for shellTabs (#211 tranche 22) — the native
 * shell's tab builder (#205, extracted from App): it owns no
 * rendered surface of its own, so, following the AuthProvider
 * stories' pattern for wrapper modules, these stories render
 * the tabs it composes inside the AppShellPage frame App
 * renders them in, with the providers App supplies. The
 * store, data source, and sync controller are fixture
 * doubles in the shape of the screens' own tests, so the
 * verses and review states are deterministic: the library
 * holds two practice passages, one due for review (its
 * nextReviewAt is long past, as in the ReviewScreen
 * stories).
 */
function storeDouble(): MemorizeStore {
  const verses = [
    {
      verse: {
        id: "practice-passage-1",
        reference: "Practice Passage 1",
        text: "The old lighthouse keeper climbed the spiral stairs each evening.",
      },
      status: "learning",
      addedAt: "2026-11-01T00:00:00.000Z",
      drillRound: 0,
      drillPeeks: 0,
      reviewsCompleted: 1,
      nextReviewAt: "2020-01-01T00:00:00.000Z",
    },
    {
      verse: {
        id: "practice-passage-2",
        reference: "Practice Passage 2",
        text: "The ferry crossed the harbor at dawn, before the gulls woke.",
      },
      status: "memorized",
      addedAt: "2026-11-02T00:00:00.000Z",
      drillRound: 3,
      drillPeeks: 1,
      reviewsCompleted: 5,
    },
  ];
  return {
    getState: () => ({ data: { verses, settings: {}, updatedAt: "2026-11-01T00:00:00.000Z" } }),
    actions: {
      addVerse: () => Promise.resolve(),
      recordReview: () => Promise.resolve(),
      removeVerse: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

const dataSourceDouble: ScriptureDataSource = {
  search: () => Promise.resolve([]),
  getVerse: () => Promise.reject(new Error("No verse in the fixture data source.")),
};

function syncControllerDouble(): SyncController {
  return {
    getState: () => ({ lastSyncedAt: null, isSyncing: false, error: null }),
    subscribe: () => () => {
      // No listeners in the double.
    },
    syncNow: () => Promise.resolve(true),
    dispose: () => {
      // Nothing to dispose in the double.
    },
  } as unknown as SyncController;
}

function Shell({ activeTabId }: { activeTabId: string }) {
  const store = storeDouble();
  return (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <VoiceProvider voice={emindrayVoice}>
          <AppShellPage
            brandLabel={i18n._({ id: "app.title", message: "Emindray" })}
            navLabel={i18n._({ id: "app.tabsLabel", message: "Emindray sections" })}
            tabs={shellTabs(store, dataSourceDouble, syncControllerDouble())}
            activeTabId={activeTabId}
            onTabSelect={() => {
              // Tab state is fixed per story so the composed tab set stays deterministic.
            }}
          />
        </VoiceProvider>
      </AuthProvider>
    </I18nProvider>
  );
}

const meta: Meta<typeof Shell> = {
  title: "Host/shellTabs",
  component: Shell,
};

export default meta;
type Story = StoryObj<typeof Shell>;

/** The shell as App opens it: the verses tab current, its screen in the frame. */
export const VersesTab: Story = {
  render: () => <Shell activeTabId="verses" />,
};

/** The review tab current: the builder's third tab, with a passage due. */
export const ReviewTab: Story = {
  render: () => <Shell activeTabId="review" />,
};
