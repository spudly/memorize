---
"@emindray/client": patch
"@emindray/web": patch
---

Give Emindray an Eciperay-style header and footer (memorize #199): @emindray/client gains an AppShellPage host shell composing the design system's routed AppShellPage with Emindray's brand, its four tabs as nav items (My verses /, Search /search, Review /review, Settings /settings), the host's signed-in/signed-out header actions, and a BigFooter carrying only live destinations (Explore + Account columns; the Legal column lights up as the legal pages land in #200/#201/#202). The web host now routes by path — the active tab derives from the URL, in-app nav/footer clicks are intercepted to stay in-page, and there is no header search (Search stays a tab). Web only; the native host keeps TabbedShellPage.
