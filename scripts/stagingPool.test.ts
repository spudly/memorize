// Unit tests for the staging pool tooling (issue #197, tranche 1).
// The #211 coverage gate enumerates packages/* only, so scripts/ is
// outside it; these tests still run in the root `test` script beside
// the other scripts/*.test.ts suites, per repo precedent.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildCreateArgs,
  buildDeployArgs,
  buildSecretsArgs,
  checkHealth,
  claimSlot,
  emptyLedger,
  loadInventory,
  releaseSlot,
  requireClaim,
  stagingSecretsFromEnv,
  validateInventory,
  type ClaimLedger,
  type StagingPoolInventory,
} from "./stagingPool.ts";

const inventory: StagingPoolInventory = {
  version: 1,
  productionApp: "emindray",
  region: "iad",
  healthPath: "/api/health",
  slots: [
    { id: "staging-1", app: "emindray-staging-1", hostname: "https://emindray-staging-1.fly.dev" },
    { id: "staging-2", app: "emindray-staging-2", hostname: "https://emindray-staging-2.fly.dev" },
  ],
};


function slotAt(inv: StagingPoolInventory, index: number) {
  const slot = inv.slots[index];
  if (!slot) throw new Error(`test inventory has no slot ${index}`);
  return slot;
}

test("the committed inventory is valid and lists only staging apps", () => {
  const committed = loadInventory();
  assert.equal(committed.productionApp, "emindray");
  assert.ok(committed.slots.length >= 2 && committed.slots.length <= 3);
  for (const slot of committed.slots) {
    assert.notEqual(slot.app, committed.productionApp);
  }
});

test("validateInventory rejects a slot naming the production app", () => {
  assert.throws(
    () =>
      validateInventory({
        ...inventory,
        slots: [
          { id: "staging-1", app: "emindray", hostname: "https://emindray.fly.dev" },
          slotAt(inventory, 1),
        ],
      }),
    /production app/,
  );
});

test("validateInventory rejects a hostname that is not the app's stable Fly hostname", () => {
  assert.throws(
    () =>
      validateInventory({
        ...inventory,
        slots: [
          { id: "staging-1", app: "emindray-staging-1", hostname: "https://example.com" },
          slotAt(inventory, 1),
        ],
      }),
    /stable Fly hostname/,
  );
});

test("claimSlot takes the first free slot and records the claim", () => {
  const { ledger, claim } = claimSlot(inventory, emptyLedger(), {
    claimedBy: "manager",
    branch: "feat/example",
    pr: 42,
    now: "2026-12-17T00:00:00.000Z",
  });
  assert.equal(claim.slotId, "staging-1");
  assert.equal(claim.pr, 42);
  assert.equal(ledger.claims.length, 1);
});

test("claimSlot skips claimed slots and fails when the pool is exhausted", () => {
  let ledger: ClaimLedger = emptyLedger();
  ledger = claimSlot(inventory, ledger, { claimedBy: "a", branch: "feat/a" }).ledger;
  const second = claimSlot(inventory, ledger, { claimedBy: "b", branch: "feat/b" });
  assert.equal(second.claim.slotId, "staging-2");
  assert.throws(
    () => claimSlot(inventory, second.ledger, { claimedBy: "c", branch: "feat/c" }),
    /No staging slot is free/,
  );
});

test("claimSlot refuses a slot that is already claimed", () => {
  const { ledger } = claimSlot(inventory, emptyLedger(), {
    slotId: "staging-1",
    claimedBy: "a",
    branch: "feat/a",
  });
  assert.throws(
    () => claimSlot(inventory, ledger, { slotId: "staging-1", claimedBy: "b", branch: "feat/b" }),
    /already claimed/,
  );
});

test("releaseSlot only lets the claimant release, and frees the slot", () => {
  const { ledger } = claimSlot(inventory, emptyLedger(), {
    claimedBy: "a",
    branch: "feat/a",
  });
  assert.throws(() => releaseSlot(ledger, { slotId: "staging-1", claimedBy: "b" }), /only the claimant/);
  const released = releaseSlot(ledger, { slotId: "staging-1", claimedBy: "a" });
  assert.equal(released.claims.length, 0);
  assert.throws(() => releaseSlot(released, { slotId: "staging-1", claimedBy: "a" }), /not claimed/);
});

test("requireClaim enforces an existing claim by the same owner", () => {
  const { ledger } = claimSlot(inventory, emptyLedger(), {
    claimedBy: "a",
    branch: "feat/a",
  });
  assert.equal(requireClaim(ledger, { slotId: "staging-1", claimedBy: "a" }).branch, "feat/a");
  assert.throws(() => requireClaim(ledger, { slotId: "staging-1", claimedBy: "b" }), /claimed by a/);
  assert.throws(() => requireClaim(ledger, { slotId: "staging-2", claimedBy: "a" }), /not claimed/);
});

test("stagingSecretsFromEnv maps only STAGING_-prefixed values and skips unset ones", () => {
  const secrets = stagingSecretsFromEnv({
    STAGING_DATABASE_URL: "postgres://qa.example/db",
    DATABASE_URL: "postgres://production.example/db",
    STAGING_SUPABASE_URL: "",
    STAGING_GOSPEL_ENGINE_API_KEY: "qa-key",
  });
  assert.deepEqual(secrets, [
    "DATABASE_URL=postgres://qa.example/db",
    "GOSPEL_ENGINE_API_KEY=qa-key",
  ]);
});

test("buildCreateArgs and buildSecretsArgs target the slot's app", () => {
  const slot = slotAt(inventory, 0);
  assert.deepEqual(buildCreateArgs(slot), ["apps", "create", "emindray-staging-1"]);
  assert.equal(buildSecretsArgs(slot, []), null);
  assert.deepEqual(buildSecretsArgs(slot, ["DATABASE_URL=x"]), [
    "secrets",
    "set",
    "--app",
    "emindray-staging-1",
    "DATABASE_URL=x",
  ]);
});

test("buildDeployArgs deploys the slot app with its own origin as VITE_SERVER_URL", () => {
  const slot = slotAt(inventory, 1);
  const { args, buildArgs } = buildDeployArgs(slot, {
    NODE_AUTH_TOKEN: "token-value",
    STAGING_VITE_SUPABASE_URL: "https://qa.supabase.co",
  });
  assert.equal(buildArgs.VITE_SERVER_URL, "https://emindray-staging-2.fly.dev");
  assert.ok(args.includes("emindray-staging-2"));
  assert.ok(args.includes("VITE_SERVER_URL=https://emindray-staging-2.fly.dev"));
  assert.ok(args.includes("NODE_AUTH_TOKEN=token-value"));
  // No production-shaped build args are ever introduced.
  assert.ok(!args.some((arg) => arg.includes("emindray.fly.dev") && !arg.includes("staging")));
});

test("checkHealth succeeds on a 200 and reports the attempt", async () => {
  const slot = slotAt(inventory, 0);
  const result = await checkHealth(slot, "/api/health", {
    fetchFn: async () => new Response("ok", { status: 200 }),
    attempts: 3,
    sleep: async () => {},
  });
  assert.deepEqual(result, { ok: true, attempts: 1, status: 200 });
});

test("checkHealth retries through failures and gives up after the attempt budget", async () => {
  const slot = slotAt(inventory, 0);
  let calls = 0;
  const recovered = await checkHealth(slot, "/api/health", {
    fetchFn: async () => {
      calls += 1;
      return new Response("no", { status: calls < 3 ? 503 : 200 });
    },
    attempts: 5,
    sleep: async () => {},
  });
  assert.equal(recovered.ok, true);
  assert.equal(recovered.attempts, 3);

  const failed = await checkHealth(slot, "/api/health", {
    fetchFn: async () => {
      throw new Error("connection refused");
    },
    attempts: 2,
    sleep: async () => {},
  });
  assert.deepEqual(failed, { ok: false, attempts: 2, status: null });
});
