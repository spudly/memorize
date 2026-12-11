# Terms of Service page — manual test steps

Colocated manual test steps for this area (issue #108). The maintained index for all manual test steps is `docs/manual-tests.md` at the repository root.

_Automated: Playwright covers routing (footer link click-through, direct /terms load) and content presence; these steps cover rendering quality and the legal text itself._

**Preconditions:** The preview deployment for the change under test.

1. **Read the terms end to end.** Open /terms and read every section. **Expected:** the text describes Emindray only (accounts, optional sync, user content = the user's own verses/collections/progress; no Eciperay practices), the operator name and the legal contact email are correct, and the contact link opens a mail compose to that address.
2. **Frame check.** At desktop and ~360px widths. **Expected:** exactly one header and one footer (the DS legal frame — no doubled shell chrome), no horizontal scrolling, headings and lists render readably.
3. **Round trip.** From /terms, follow the footer's Review link, then the browser Back button. **Expected:** the app returns to the Review tab in-page, and Back returns to the terms.

**Run when:** `packages/web/src/pages/**`, `packages/client/src/legalUrls.ts`, `@spudly/ui` LegalDocumentPage changes.
