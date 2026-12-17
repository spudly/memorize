import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { i18n } from "../locales/i18n";

import ConsentPreferencesPage from "./ConsentPreferencesPage";

/**
 * Stories for ConsentPreferencesPage (#211 tranche 26) —
 * the Consent Preferences page at /privacy/consent
 * (#202): a thin host over the DS LegalDocumentPage,
 * with no props and no state. The page composes its
 * title, brand/sign-in links, and the shell's signed-out
 * footer from the real tab hrefs, the real shell footer
 * builder, and the real consent-preferences document
 * sections — the contract the page's own tests pin — so
 * its one deterministic state is the document itself.
 * The page reads copy through the i18n singleton, so it
 * renders inside the same I18nProvider App mounts. App
 * renders this page instead of the tabbed shell on its
 * path, so the story renders it standalone too, never
 * wrapped in the shell.
 */
const meta: Meta<typeof ConsentPreferencesPage> = {
  title: "Host/ConsentPreferencesPage",
  component: ConsentPreferencesPage,
};

export default meta;
type Story = StoryObj<typeof ConsentPreferencesPage>;

/** The full consent-preferences document in its public frame, with the signed-out footer. */
export const Default: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <ConsentPreferencesPage />
    </I18nProvider>
  ),
};
