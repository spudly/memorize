# Consent Preferences page — manual test steps

Colocated manual test steps for this area (issue #108). The maintained index for all manual test steps is `docs/manual-tests.md` at the repository root.

_Automated: Playwright covers routing (footer link click-through, direct /privacy/consent load) and content presence; these steps cover rendering quality and the legal text itself._

**Preconditions:** The preview deployment for the change under test.

1. **Read the page end to end.** Open /privacy/consent and read every section. **Expected:** the text describes Emindray's actual choices only (no account needed, optional sync, web search via Gospel Engine, export, account deletion by email), states plainly that there is no sale/sharing, advertising, analytics, or app-set cookies to opt out of, carries NO Do-Not-Sell section, and the operator name and legal contact email are correct, with the contact link opening a mail compose to that address.
2. **Frame check.** At desktop and ~360px widths. **Expected:** exactly one header and one footer (the DS legal frame — no doubled shell chrome), no horizontal scrolling, headings and lists render readably.
3. **Round trip.** From /privacy/consent, follow the footer's Review link, then the browser Back button. **Expected:** the app returns to the Review tab in-page, and Back returns to the consent page.

**Run when:** `packages/web/src/pages/**`, `packages/client/src/legalUrls.ts`, `@spudly/ui` LegalDocumentPage changes.
