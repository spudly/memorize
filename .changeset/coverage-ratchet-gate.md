---
"@emindray/client": patch
---

Internal test tooling with no user-visible effect: a coverage ratchet gate (#211 tranche 1) now fails CI when a non-test module in packages/* lands without a colocated unit test, a component module lands without colocated stories, or a platform-specific module lands without a colocated native test. Today's gaps are recorded exactly in scripts/coverageAllowlist.json; the gate also fails when a listed gap is filled but its entry is not removed, so the allowlist only ever shrinks as backfill tranches land.
