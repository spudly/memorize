---
"@emindray/client": patch
"@emindray/web": patch
---

Add the Privacy Policy page at /privacy (memorize #200): @emindray/client gains the canonical legal constants (legalUrls: production base URL, privacy policy URL, operator name, legal contact email). The web host renders the design system's LegalDocumentPage standalone on /privacy — the DS page owns its frame and landmarks — with the policy text as structured data in pages/legal/privacyPolicyContent.ts, written from the audited practice inventory (local-first, optional Supabase/Fly sync, Gospel Engine search queries, no analytics/ads/cookies). The shell footer's new Legal column links Privacy Policy only; Terms (#201) and Consent (#202) light up as they land. The final policy text is presented for Stephen's approval on the PR before it is reported ready.
