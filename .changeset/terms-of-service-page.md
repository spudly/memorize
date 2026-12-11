---
"@emindray/client": patch
"@emindray/web": patch
---

Add the Terms of Service page at /terms (memorize #201): @emindray/client's legalUrls gains TERMS_URL alongside PRIVACY_POLICY_URL. The web host renders the design system's LegalDocumentPage standalone on /terms — the DS page owns its frame and landmarks — with the terms text as structured data in pages/legal/termsOfServiceContent.ts, drafted for Emindray (accounts, optional sync, and user content as the user's own verses, collections, and progress; operator Stephen Sorensen, legal contact shuoink+emindraylegal@gmail.com). The shell footer's Legal column now links Terms of Service alongside Privacy Policy; Consent (#202) lights up as it lands. The final terms text is presented for Stephen's approval on the PR before it is reported ready.
