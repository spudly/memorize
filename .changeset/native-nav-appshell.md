---
"@emindray/app": patch
"@emindray/client": patch
"@emindray/web": patch
---

Adopt the shared native navigation model (memorize #205, DS #1178/#1181): @spudly/ui bumps to ^18.0.0, whose AppShellPage carries the new Emindray section kinds and the immersive tab-bar presentation. @emindray/client's AppShellPage gains the native tab-bar form — sections pass as data (id, label, type, content) with the active section id and an onTabSelect callback, and the DS shell renders its own bottom bar. All four tabs are typed on both hosts (verses, find for search, review, settings) so they render DS icons instead of label-only. The native host migrates from TabbedShellPage to AppShellPage; the memorization drill and signed-in auth surfaces stay the immersive override (activeTabId null, no tab bar, memorize://drill/<id> deep links unchanged).
