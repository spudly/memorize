---
"@emindray/client": patch
"@emindray/web": patch
---

Add the Consent Preferences page at /privacy/consent (memorize #202): @emindray/client's legalUrls gains CONSENT_URL alongside PRIVACY_POLICY_URL and TERMS_URL. The web host renders the design system's LegalDocumentPage standalone on /privacy/consent — the DS page owns its frame and landmarks — with the consent text as structured data in pages/legal/consentPreferencesContent.ts, written for Emindray's actual data posture per Stephen's plan approval: consent preferences only (use without an account, optional account and sync, web scripture search, data export, account deletion by email) and NO Do-Not-Sell section, because Emindray sells nothing and shares nothing with advertisers. The shell footer's Legal column now links Consent Preferences alongside Privacy Policy and Terms of Service.
