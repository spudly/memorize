import type { FC } from "react";
import { LegalDocumentPage } from "@spudly/ui/pages";

import { buildShellFooter } from "../components/shellFooter";
import { TAB_HREFS } from "../lib/tabRouting";
import { i18n } from "../locales/i18n";

import { privacyPolicySections } from "./legal/privacyPolicyContent";

/**
 * The Privacy Policy at /privacy (#200). The design system's
 * LegalDocumentPage renders its own full public frame (header,
 * document, BigFooter) and owns the page landmarks, so the host
 * renders it INSTEAD of the tabbed shell on this path — never
 * wrapped in the shell. The footer data is the shell's own
 * footer (signed-out variant: the legal page is public), so the
 * Legal column here matches the one in the app.
 */
const PrivacyPolicyPage: FC = () => {
  const exploreLinks = [
    { label: i18n._({ id: "tab.myVerses", message: "My verses" }), href: TAB_HREFS.verses },
    { label: i18n._({ id: "tab.search", message: "Search" }), href: TAB_HREFS.search },
    { label: i18n._({ id: "tab.review", message: "Review" }), href: TAB_HREFS.review },
    { label: i18n._({ id: "tab.settings", message: "Settings" }), href: TAB_HREFS.settings },
  ];
  return (
    <LegalDocumentPage
      title={i18n._({ id: "legal.privacyPolicyTitle", message: "Privacy Policy" })}
      lastUpdated="December 10, 2026"
      sections={privacyPolicySections}
      brandLabel={i18n._({ id: "app.title", message: "Emindray" })}
      brandHref={TAB_HREFS.verses}
      signInLabel={i18n._({ id: "shell.signIn", message: "Sign in" })}
      signInHref="/sign-in"
      footer={buildShellFooter(exploreLinks, false)}
    />
  );
};

export default PrivacyPolicyPage;
