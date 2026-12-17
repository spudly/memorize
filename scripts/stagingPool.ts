// Staging pool tooling for signed-in preview screenshots (issue #197).
//
// Since #198 the web app is served by the Fly server (production app
// `emindray`), so the pool is a small set of persistent Fly staging
// apps with stable hostnames — a browser stays signed in per hostname,
// which is what per-PR review apps (pr-<number>-emindray, ephemeral
// hostnames) cannot give signed-in screenshot captures.
//
// The inventory (docs/staging-pool.json) is the only source of slots:
// no staging app outside it may be created or used. Claim state lives
// in a runtime ledger file, never in the repo: by default
// `.staging-pool-state.json` at the repo root (gitignored); the repo
// managers point EMINDRAY_STAGING_POOL_STATE at one shared ledger so
// every pool worktree on the machine claims against the same state.
//
// Staging runs on preview/QA data only. Runtime secrets are set on a
// slot ONLY from STAGING_-prefixed environment variables (mapped to
// the server's own names by stagingSecretsFromEnv below), so a
// production credential can never be copied onto a staging app by
// this tooling.
//
// Usage (from the repo root):
//   npx tsx scripts/stagingPool.ts list
//   npx tsx scripts/stagingPool.ts claim --by <owner> --branch <branch> [--slot <id>] [--pr <number>]
//   npx tsx scripts/stagingPool.ts create --slot <id> [--dry-run]
//   npx tsx scripts/stagingPool.ts deploy --slot <id> --by <owner> [--dry-run]
//   npx tsx scripts/stagingPool.ts health --slot <id>
//   npx tsx scripts/stagingPool.ts release --slot <id> --by <owner>
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type StagingSlot = {
  id: string;
  app: string;
  hostname: string;
};

export type StagingPoolInventory = {
  version: number;
  productionApp: string;
  region: string;
  healthPath: string;
  slots: StagingSlot[];
};

export type SlotClaim = {
  slotId: string;
  claimedBy: string;
  branch: string;
  pr: number | null;
  claimedAt: string;
};

export type ClaimLedger = {
  claims: SlotClaim[];
};

export const inventoryPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "docs",
  "staging-pool.json",
);

export function loadInventory(path: string = inventoryPath): StagingPoolInventory {
  const inventory = JSON.parse(readFileSync(path, "utf8")) as StagingPoolInventory;
  validateInventory(inventory);
  return inventory;
}

/** The inventory contract: 2–3 slots, stable Fly hostnames, no production app. */
export function validateInventory(inventory: StagingPoolInventory): void {
  if (inventory.slots.length < 2 || inventory.slots.length > 3) {
    throw new Error(
      `Staging pool must define 2-3 slots, found ${inventory.slots.length}.`,
    );
  }
  if (!inventory.healthPath.startsWith("/")) {
    throw new Error(`healthPath must be an absolute path, got ${inventory.healthPath}.`);
  }
  const ids = new Set<string>();
  const apps = new Set<string>();
  for (const slot of inventory.slots) {
    if (ids.has(slot.id)) throw new Error(`Duplicate staging slot id: ${slot.id}`);
    if (apps.has(slot.app)) throw new Error(`Duplicate staging app name: ${slot.app}`);
    ids.add(slot.id);
    apps.add(slot.app);
    if (slot.app === inventory.productionApp) {
      throw new Error(
        `Slot ${slot.id} names the production app (${slot.app}); staging slots must be separate apps.`,
      );
    }
    if (slot.hostname !== `https://${slot.app}.fly.dev`) {
      throw new Error(
        `Slot ${slot.id} hostname ${slot.hostname} is not the stable Fly hostname for ${slot.app}.`,
      );
    }
  }
}

export function emptyLedger(): ClaimLedger {
  return { claims: [] };
}

export function loadLedger(path: string): ClaimLedger {
  if (!existsSync(path)) return emptyLedger();
  return JSON.parse(readFileSync(path, "utf8")) as ClaimLedger;
}

export function saveLedger(path: string, ledger: ClaimLedger): void {
  writeFileSync(path, `${JSON.stringify(ledger, null, 2)}\n`);
}

export function findSlot(inventory: StagingPoolInventory, slotId: string): StagingSlot {
  const slot = inventory.slots.find((candidate) => candidate.id === slotId);
  if (!slot) throw new Error(`Unknown staging slot: ${slotId}`);
  return slot;
}

/**
 * Claim a slot (a specific one, or the first free one). Pure: returns a
 * new ledger. Throws when the requested slot — or every slot — is
 * already claimed, mirroring the worktree pool's no-free-tree stop.
 */
export function claimSlot(
  inventory: StagingPoolInventory,
  ledger: ClaimLedger,
  request: { slotId?: string; claimedBy: string; branch: string; pr?: number | null; now?: string },
): { ledger: ClaimLedger; claim: SlotClaim } {
  if (!request.claimedBy) throw new Error("claim requires --by <owner>.");
  if (!request.branch) throw new Error("claim requires --branch <branch>.");
  const claimedIds = new Set(ledger.claims.map((claim) => claim.slotId));
  const slot = request.slotId
    ? findSlot(inventory, request.slotId)
    : inventory.slots.find((candidate) => !claimedIds.has(candidate.id));
  if (!slot) {
    throw new Error("No staging slot is free; wait for a release instead of creating an app.");
  }
  if (claimedIds.has(slot.id)) {
    throw new Error(`Staging slot ${slot.id} is already claimed.`);
  }
  const claim: SlotClaim = {
    slotId: slot.id,
    claimedBy: request.claimedBy,
    branch: request.branch,
    pr: request.pr ?? null,
    claimedAt: request.now ?? new Date().toISOString(),
  };
  return { ledger: { claims: [...ledger.claims, claim] }, claim };
}

/** Release a slot. Only the recorded claimant may release it. */
export function releaseSlot(
  ledger: ClaimLedger,
  request: { slotId: string; claimedBy: string },
): ClaimLedger {
  const claim = ledger.claims.find((candidate) => candidate.slotId === request.slotId);
  if (!claim) throw new Error(`Staging slot ${request.slotId} is not claimed.`);
  if (claim.claimedBy !== request.claimedBy) {
    throw new Error(
      `Staging slot ${request.slotId} is claimed by ${claim.claimedBy}; only the claimant may release it.`,
    );
  }
  return { claims: ledger.claims.filter((candidate) => candidate.slotId !== request.slotId) };
}

export function requireClaim(
  ledger: ClaimLedger,
  request: { slotId: string; claimedBy: string },
): SlotClaim {
  const claim = ledger.claims.find((candidate) => candidate.slotId === request.slotId);
  if (!claim) throw new Error(`Staging slot ${request.slotId} is not claimed; claim it first.`);
  if (claim.claimedBy !== request.claimedBy) {
    throw new Error(
      `Staging slot ${request.slotId} is claimed by ${claim.claimedBy}, not ${request.claimedBy}.`,
    );
  }
  return claim;
}

/**
 * The STAGING_-prefixed environment variables this tooling maps onto a
 * slot's Fly secrets. A variable that is unset or empty is skipped,
 * never written empty (same rule as the Fly review-apps workflow).
 * Unprefixed (production-shaped) variables are never read.
 */
export const stagingSecretNames = [
  "DATABASE_URL",
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_ANON_KEY",
  "GOSPEL_ENGINE_API_KEY",
] as const;

export function stagingSecretsFromEnv(env: NodeJS.ProcessEnv): string[] {
  const secrets: string[] = [];
  for (const name of stagingSecretNames) {
    const value = env[`STAGING_${name}`];
    if (value) secrets.push(`${name}=${value}`);
  }
  return secrets;
}

/** flyctl arguments to create a slot's app (idempotent at the call site). */
export function buildCreateArgs(slot: StagingSlot): string[] {
  return ["apps", "create", slot.app];
}

export function buildSecretsArgs(slot: StagingSlot, secrets: string[]): string[] | null {
  if (secrets.length === 0) return null;
  return ["secrets", "set", "--app", slot.app, ...secrets];
}

/**
 * flyctl arguments to deploy the checked-out branch to a slot. Mirrors
 * the review-apps workflow: repo-root fly.toml, remote-only build, the
 * web bundle pointed at the slot's own stable origin, and the GitHub
 * Packages token passed as a BuildKit secret from the NODE_AUTH_TOKEN
 * environment variable (same shape as the Fly workflows; the deploy
 * command in main() requires it and redacts it from printed output).
 */
export function buildDeployArgs(
  slot: StagingSlot,
  env: NodeJS.ProcessEnv,
): { args: string[]; buildArgs: Record<string, string> } {
  const buildArgs: Record<string, string> = {
    VITE_SERVER_URL: slot.hostname,
  };
  if (env.STAGING_VITE_SUPABASE_URL) {
    buildArgs.VITE_SUPABASE_URL = env.STAGING_VITE_SUPABASE_URL;
  }
  if (env.STAGING_VITE_SUPABASE_ANON_KEY) {
    buildArgs.VITE_SUPABASE_ANON_KEY = env.STAGING_VITE_SUPABASE_ANON_KEY;
  }
  const args = ["deploy", "--remote-only", "--config", "fly.toml", "--app", slot.app];
  for (const [name, value] of Object.entries(buildArgs)) {
    args.push("--build-arg", `${name}=${value}`);
  }
  // Same shape as the Fly workflows: the token value rides in the
  // argument, so callers must never print these args unredacted.
  if (env.NODE_AUTH_TOKEN) {
    args.push("--build-secret", `NODE_AUTH_TOKEN=${env.NODE_AUTH_TOKEN}`);
  }
  return { args, buildArgs };
}

export type HealthResult = { ok: boolean; attempts: number; status: number | null };

/** Poll the slot's health endpoint (fly.toml's /api/health) until it answers 200. */
export async function checkHealth(
  slot: StagingSlot,
  healthPath: string,
  options: {
    fetchFn?: typeof fetch;
    attempts?: number;
    delayMs?: number;
    sleep?: (ms: number) => Promise<void>;
  } = {},
): Promise<HealthResult> {
  const fetchFn = options.fetchFn ?? fetch;
  const attempts = options.attempts ?? 30;
  const delayMs = options.delayMs ?? 10_000;
  const sleep =
    options.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  let status: number | null = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetchFn(`${slot.hostname}${healthPath}`);
      status = response.status;
      if (response.ok) return { ok: true, attempts: attempt, status };
    } catch {
      status = null;
    }
    if (attempt < attempts) await sleep(delayMs);
  }
  return { ok: false, attempts, status };
}

function runFlyctl(args: string[], env: NodeJS.ProcessEnv = process.env): void {
  execFileSync("flyctl", args, { stdio: "inherit", env });
}

function flagValue(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
}

function ledgerPath(): string {
  return (
    process.env.EMINDRAY_STAGING_POOL_STATE ??
    join(dirname(fileURLToPath(import.meta.url)), "..", ".staging-pool-state.json")
  );
}

async function main(argv: string[]): Promise<void> {
  const [command, ...rest] = argv;
  const inventory = loadInventory();
  const statePath = ledgerPath();
  const dryRun = rest.includes("--dry-run");

  if (command === "list") {
    const ledger = loadLedger(statePath);
    for (const slot of inventory.slots) {
      const claim = ledger.claims.find((candidate) => candidate.slotId === slot.id);
      console.log(
        claim
          ? `${slot.id}  ${slot.app}  ${slot.hostname}  CLAIMED by ${claim.claimedBy} (branch ${claim.branch}${claim.pr ? `, PR #${claim.pr}` : ""}, since ${claim.claimedAt})`
          : `${slot.id}  ${slot.app}  ${slot.hostname}  free`,
      );
    }
    return;
  }

  if (command === "claim") {
    const ledger = loadLedger(statePath);
    const prRaw = flagValue(rest, "--pr");
    const { ledger: next, claim } = claimSlot(inventory, ledger, {
      slotId: flagValue(rest, "--slot"),
      claimedBy: flagValue(rest, "--by") ?? "",
      branch: flagValue(rest, "--branch") ?? "",
      pr: prRaw ? Number(prRaw) : null,
    });
    saveLedger(statePath, next);
    const slot = findSlot(inventory, claim.slotId);
    console.log(`Claimed ${slot.id} (${slot.hostname}) for ${claim.branch}.`);
    return;
  }

  if (command === "release") {
    const slotId = flagValue(rest, "--slot") ?? "";
    const next = releaseSlot(loadLedger(statePath), {
      slotId,
      claimedBy: flagValue(rest, "--by") ?? "",
    });
    saveLedger(statePath, next);
    console.log(`Released staging slot ${slotId}.`);
    return;
  }

  if (command === "create" || command === "deploy") {
    const slot = findSlot(inventory, flagValue(rest, "--slot") ?? "");
    if (command === "deploy") {
      requireClaim(loadLedger(statePath), {
        slotId: slot.id,
        claimedBy: flagValue(rest, "--by") ?? "",
      });
      if (!process.env.NODE_AUTH_TOKEN) {
        throw new Error(
          "NODE_AUTH_TOKEN is not set; the Fly build needs it as a BuildKit secret to install @spudly/ui from GitHub Packages.",
        );
      }
    }
    const steps: string[][] = [];
    if (command === "create") {
      steps.push(buildCreateArgs(slot));
      const secretsArgs = buildSecretsArgs(slot, stagingSecretsFromEnv(process.env));
      if (secretsArgs) steps.push(secretsArgs);
    } else {
      steps.push(buildDeployArgs(slot, process.env).args);
    }
    for (const args of steps) {
      // Secret values are redacted in the printed command; flyctl still
      // receives the real arguments when the step runs.
      const printable = args.map((arg) =>
        ["NODE_AUTH_TOKEN", ...stagingSecretNames].some((name) => arg.startsWith(`${name}=`))
          ? `${arg.split("=")[0]}=<redacted>`
          : arg,
      );
      console.log(`flyctl ${printable.join(" ")}`);
      if (!dryRun) runFlyctl(args);
    }
    if (dryRun) console.log("Dry run: no flyctl command was executed.");
    return;
  }

  if (command === "health") {
    const slot = findSlot(inventory, flagValue(rest, "--slot") ?? "");
    const result = await checkHealth(slot, inventory.healthPath);
    if (!result.ok) {
      throw new Error(
        `Health check failed for ${slot.hostname}${inventory.healthPath} after ${result.attempts} attempts (last status: ${result.status ?? "no response"}).`,
      );
    }
    console.log(`Healthy: ${slot.hostname}${inventory.healthPath} (attempt ${result.attempts}).`);
    return;
  }

  throw new Error(
    "Usage: stagingPool.ts <list|claim|create|deploy|health|release> [flags] — see docs/staging-pool.md.",
  );
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
