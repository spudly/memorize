import type { FC } from "react";
import { LegalDocumentPage } from "@spudly/ui/pages";

import { buildShellFooter } from "../components/shellFooter";
import { TAB_HREFS } from "../lib/tabRouting";
import { i18n } from "../locales/i18n";

import { consentPreferencesSections } from "./legal/consentPreferencesContent";

/**
 * The Consent Preferences page at /privacy/consent (#202). The
 * design system's LegalDocumentPage renders its own full public
 * frame (header, document, BigFooter) and owns the page
 * landmarks, so the host renders it INSTEAD of the tabbed shell
 * on this path — never wrapped in the shell. The footer data is
 * the shell's own footer (signed-out variant: the page is
 * public), so the Legal column here matches the one in the app.
 */
const ConsentPreferencesPage: FC = () => {
  const exploreLinks = [
    { label: i18n._({ id: "tab.myVerses", message: "My verses" }), href: TAB_HREFS.verses },
    { label: i18n._({ id: "tab.search", message: "Search" }), href: TAB_HREFS.search },
    { label: i18n._({ id: "tab.review", message: "Review" }), href: TAB_HREFS.review },
    { label: i18n._({ id: "tab.settings", message: "Settings" }), href: TAB_HREFS.settings },
  ];
  return (
    <LegalDocumentPage
      title={i18n._({ id: "legal.consentPreferencesTitle", message: "Consent Preferences" })}
      lastUpdated="December 11, 2026"
      sections={consentPreferencesSections}
      brandLabel={i18n._({ id: "app.title", message: "Emindray" })}
      brandHref={TAB_HREFS.verses}
      signInLabel={i18n._({ id: "shell.signIn", message: "Sign in" })}
      signInHref="/sign-in"
      footer={buildShellFooter(exploreLinks, false)}
    />
  );
};

export default ConsentPreferencesPage;
