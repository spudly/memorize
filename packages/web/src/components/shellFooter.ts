import type { AppShellPageTab } from "@emindray/client/AppShellPage";
import type { BigFooterData } from "@spudly/ui";

import { TAB_HREFS } from "../lib/tabRouting";
import { i18n } from "../locales/i18n";

/**
 * The shell's footer data (#199): only live destinations —
 * the Explore column is the four tab paths; the Account
 * column is Settings when signed in, the auth paths when
 * signed out. There is NO Legal column yet: Emindray's legal
 * pages land in #200 (/privacy), #201 (/terms), and #202
 * (/privacy/consent), and each legal link lights up here as
 * its page lands (no dead links).
 */
export const buildShellFooter = (tabs: AppShellPageTab[], signedIn: boolean): BigFooterData => ({
  brand: { label: i18n._({ id: "app.title", message: "Emindray" }), href: TAB_HREFS.verses },
  columns: [
    {
      title: i18n._({ id: "shell.footerExplore", message: "Explore" }),
      links: tabs.map((tabItem) => ({ label: tabItem.label, href: tabItem.href })),
    },
    {
      title: i18n._({ id: "shell.footerAccount", message: "Account" }),
      links: signedIn
        ? [
            {
              label: i18n._({ id: "tab.settings", message: "Settings" }),
              href: TAB_HREFS.settings,
            },
          ]
        : [
            { label: i18n._({ id: "shell.signIn", message: "Sign in" }), href: "/sign-in" },
            { label: i18n._({ id: "shell.signUp", message: "Create account" }), href: "/sign-up" },
          ],
    },
  ],
  storeLinks: [],
  socialLinks: [],
});
