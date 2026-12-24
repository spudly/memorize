import type { AppShellPageTab } from "@emindray/client/AppShellPage";
import type { BigFooterData } from "@spudly/ui/pages";

import { TAB_HREFS } from "../lib/tabRouting";
import { i18n } from "../locales/i18n";

/**
 * The shell's footer data (#199): only live destinations —
 * the Explore column is the four tab paths; the Account
 * column is Settings when signed in, the auth paths when
 * signed out. The Legal column lights up one link at a time
 * as the legal pages land: Privacy Policy (/privacy) with
 * #200, Terms of Service (/terms) with #201, and Consent
 * Preferences (/privacy/consent) with #202 (no dead links).
 */
const accountLinks = (signedIn: boolean): { label: string; href: string }[] =>
  signedIn
    ? [{ label: i18n._({ id: "tab.settings", message: "Settings" }), href: TAB_HREFS.settings }]
    : [
        { label: i18n._({ id: "shell.signIn", message: "Sign in" }), href: "/sign-in" },
        { label: i18n._({ id: "shell.signUp", message: "Create account" }), href: "/sign-up" },
      ];

const legalLinks = (): { label: string; href: string }[] => [
  { label: i18n._({ id: "legal.privacyPolicyTitle", message: "Privacy Policy" }), href: "/privacy" },
  { label: i18n._({ id: "legal.termsOfServiceTitle", message: "Terms of Service" }), href: "/terms" },
  {
    label: i18n._({ id: "legal.consentPreferencesTitle", message: "Consent Preferences" }),
    href: "/privacy/consent",
  },
];

export const buildShellFooter = (
  tabs: Pick<AppShellPageTab, "label" | "href">[],
  signedIn: boolean,
): BigFooterData => ({
  brand: { label: i18n._({ id: "app.title", message: "Emindray" }), href: TAB_HREFS.verses },
  columns: [
    {
      title: i18n._({ id: "shell.footerExplore", message: "Explore" }),
      links: tabs.map((tabItem) => ({ label: tabItem.label, href: tabItem.href })),
    },
    { title: i18n._({ id: "shell.footerLegal", message: "Legal" }), links: legalLinks() },
    {
      title: i18n._({ id: "shell.footerAccount", message: "Account" }),
      links: accountLinks(signedIn),
    },
  ],
  storeLinks: [],
  socialLinks: [],
});
