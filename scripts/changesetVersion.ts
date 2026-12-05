// Version step for the Pending Release PR (see the `version-script` input
// in .github/workflows/release.yml): bump the fixed-group versions with
// changesets, then stamp expo.version to match (scripts/syncExpoVersion.ts).
//
// This wrapper exists because changesets/action executes the version
// script via @actions/exec without a shell, so a compound command like
// `npx changeset version && npx tsx scripts/syncExpoVersion.ts` would pass
// `&& …` to npx as arguments and the stamp would never run.
import { execFileSync } from "node:child_process";

execFileSync("npx", ["changeset", "version"], { stdio: "inherit" });
execFileSync("npx", ["tsx", "scripts/syncExpoVersion.ts"], { stdio: "inherit" });
