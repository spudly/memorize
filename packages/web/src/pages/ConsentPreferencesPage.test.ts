/**
 * ConsentPreferencesPage tests for the web host (#202), in the
 * web package's node:test style with the module-mock pattern:
 * the DS LegalDocumentPage is doubled by a recording stand-in
 * (`@spudly/ui` pulls in react-native, which a plain Node test
 * process cannot parse) and the locales module's i18n singleton
 * is doubled by a pass-through (the real singleton activates
 * catalogs at load), while the page, the real shell footer
 * builder, the real tab hrefs, and the real consent-preferences
 * document sections run unmodified. The page is then
 * server-rendered.
 *
 * The contract pinned here: the page renders the DS legal
 * document page directly (never the tabbed shell) with the
 * consent-preferences title, its last-updated date, and the real
 * document sections; the brand and sign-in links point at the
 * verses tab and /sign-in; and the footer is the shell's own
 * signed-out footer — the four explore tabs, the three legal
 * links, and the sign-in / create-account account column.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";

type PageProps = Record<string, unknown>;

const pageCapture = new Map<string, PageProps>();
function LegalDocumentPageStub(props: PageProps): ReactNode {
  pageCapture.set("props", props);
  return createElement("div", null, "legal-document-page");
}

const passThroughI18n = {
  _: (descriptor: { message: string }): string => descriptor.message,
};

mock.module("@spudly/ui/pages", {
  exports: { LegalDocumentPage: LegalDocumentPageStub },
});
mock.module("../locales/i18n.ts", {
  exports: { i18n: passThroughI18n },
});

const { default: ConsentPreferencesPage } = await import("./ConsentPreferencesPage");
const { consentPreferencesSections } = await import("./legal/consentPreferencesContent");

const renderPage = (): PageProps => {
  pageCapture.clear();
  const html = renderToString(createElement(ConsentPreferencesPage));
  assert.match(html, /legal-document-page/);
  const props = pageCapture.get("props");
  assert.ok(props, "the legal document page was rendered");
  return props;
};

await test("the page renders the legal document with its title, date, and real sections", () => {
  const props = renderPage();
  assert.equal(props.title, "Consent Preferences");
  assert.equal(props.lastUpdated, "December 11, 2026");
  assert.equal(props.sections, consentPreferencesSections, "the real document sections cross as-is");
  assert.ok((props.sections as unknown[]).length > 0, "the document has sections");
  assert.equal(props.brandLabel, "Emindray");
  assert.equal(props.brandHref, "/");
  assert.equal(props.signInLabel, "Sign in");
  assert.equal(props.signInHref, "/sign-in");
});

await test("the footer is the shell's signed-out footer", () => {
  const props = renderPage();
  assert.deepEqual(props.footer, {
    brand: { label: "Emindray", href: "/" },
    columns: [
      {
        title: "Explore",
        links: [
          { label: "My verses", href: "/" },
          { label: "Search", href: "/search" },
          { label: "Review", href: "/review" },
          { label: "Settings", href: "/settings" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Privacy Policy", href: "/privacy" },
          { label: "Terms of Service", href: "/terms" },
          { label: "Consent Preferences", href: "/privacy/consent" },
        ],
      },
      {
        title: "Account",
        links: [
          { label: "Sign in", href: "/sign-in" },
          { label: "Create account", href: "/sign-up" },
        ],
      },
    ],
    storeLinks: [],
    socialLinks: [],
  });
});
