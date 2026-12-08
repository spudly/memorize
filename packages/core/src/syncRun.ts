import type { AppData, MemorizedVerse } from "@emindray/types";

import type { SyncState } from "./storage";
import type { SyncClient, SyncOutcome, SyncPullResult, SyncPushResult } from "./sync";
import {
  applyPulled,
  planPush,
  planSettings,
  type MergeOutcome,
  type PushPlan,
  type SettingsPlan,
} from "./syncInternals";

/** The sync pass itself (see sync.ts for the design). */

type RunInput = {
  data: AppData;
  state: SyncState;
  userId: string;
  accessToken: string;
  client: SyncClient;
  now?: Date;
};

type PushContext = {
  input: RunInput;
  state: SyncState;
  merged: MergeOutcome;
  pulled: SyncPullResult;
  adopting: boolean;
  settingsPlan: SettingsPlan;
};

function cloneState(state: SyncState): SyncState {
  return {
    ...state,
    syncedVerses: { ...state.syncedVerses },
    syncedTombstones: { ...state.syncedTombstones },
    syncedSettings: state.syncedSettings ? { ...state.syncedSettings } : null,
    adoptedUserIds: [...state.adoptedUserIds],
  };
}

/** Record what the server is now known to hold, after a push round-trip. */
function recordPushed(state: SyncState, pushed: SyncPushResult): void {
  for (const v of pushed.verses) {
    if (v.updatedAt !== undefined) state.syncedVerses[v.verse.id] = v.updatedAt;
  }
  for (const t of pushed.tombstones) {
    state.syncedTombstones[t.verseId] = t.deletedAt;
  }
}

/** Record pulled records that survived the merge unchanged as server-known. */
function recordPulled(state: SyncState, pulled: SyncPullResult, verses: MemorizedVerse[]): void {
  for (const v of pulled.verses) {
    const current = verses.find((x) => x.verse.id === v.verse.id);
    if (current && JSON.stringify(current) === JSON.stringify(v) && v.updatedAt !== undefined) {
      state.syncedVerses[v.verse.id] = v.updatedAt;
    }
  }
  for (const t of pulled.tombstones) {
    state.syncedTombstones[t.verseId] = t.deletedAt;
  }
}

type PushOutcome = {
  verses: MemorizedVerse[];
  settings: AppData["settings"];
  cursor: string;
  pushedVerses: number;
  pushedTombstones: number;
};

function baseOutcome(ctx: PushContext, plan: PushPlan): PushOutcome {
  return {
    verses: ctx.merged.verses,
    settings: ctx.settingsPlan.settings,
    cursor: ctx.pulled.cursor,
    pushedVerses: plan.verses.length,
    pushedTombstones: plan.tombstones.length,
  };
}

async function pushIfNeeded(ctx: PushContext): Promise<PushOutcome> {
  const plan = planPush(ctx.merged, ctx.pulled, ctx.state, ctx.adopting);
  const base = baseOutcome(ctx, plan);
  if (
    plan.verses.length === 0 &&
    plan.tombstones.length === 0 &&
    ctx.settingsPlan.forPush === null
  ) {
    return base;
  }
  const pushed = await ctx.input.client.push(
    { verses: plan.verses, tombstones: plan.tombstones, settings: ctx.settingsPlan.forPush },
    ctx.input.accessToken,
  );
  // The server's merged records are authoritative for pushed ids:
  // another device may have contributed progress the merge kept.
  const authoritative = new Map(pushed.verses.map((v) => [v.verse.id, v]));
  const verses = ctx.merged.verses.map((v) => authoritative.get(v.verse.id) ?? v);
  recordPushed(ctx.state, pushed);
  if (pushed.settings) {
    ctx.state.syncedSettings = pushed.settings;
    return { ...base, verses, settings: pushed.settings.settings, cursor: pushed.cursor };
  }
  if (ctx.settingsPlan.forPush) {
    ctx.state.syncedSettings = ctx.settingsPlan.forPush;
  }
  return { ...base, verses, cursor: pushed.cursor };
}

type OutcomeContext = {
  input: RunInput;
  state: SyncState;
  merged: MergeOutcome;
  pulled: SyncPullResult;
  pushed: PushOutcome;
};

function buildOutcome({ input, state, merged, pulled, pushed }: OutcomeContext): SyncOutcome {
  const changed =
    JSON.stringify(pushed.verses) !== JSON.stringify(input.data.verses) ||
    JSON.stringify(merged.tombstones) !== JSON.stringify(input.data.deletedVerses ?? []) ||
    JSON.stringify(pushed.settings) !== JSON.stringify(input.data.settings);
  return {
    data: changed
      ? {
          ...input.data,
          verses: pushed.verses,
          deletedVerses: merged.tombstones,
          settings: pushed.settings,
        }
      : input.data,
    state,
    pushedVerses: pushed.pushedVerses,
    pushedTombstones: pushed.pushedTombstones,
    pulledVerses: pulled.verses.length,
    pulledTombstones: pulled.tombstones.length,
  };
}

/**
 * Run one sync pass: pull (since the persisted cursor) → merge →
 * push the records the server has not seen (or, on the adoption
 * pass, every local record) → apply the server's authoritative
 * merged records for the pushed ids → advance the cursor. Pure
 * with respect to local state: it never mutates its inputs, and it
 * throws on any transport failure BEFORE producing an outcome, so
 * the caller leaves local state untouched by not committing.
 */
export async function syncWithServer(input: RunInput): Promise<SyncOutcome> {
  const state = cloneState(input.state);
  const adopting = !state.adoptedUserIds.includes(input.userId);
  const pulled = await input.client.pull(adopting ? null : state.cursor, input.accessToken);
  const merged = applyPulled(input.data, pulled);
  const settingsPlan = planSettings(input.data, state, pulled);
  const pushed = await pushIfNeeded({ input, state, merged, pulled, adopting, settingsPlan });
  recordPulled(state, pulled, pushed.verses);
  if (adopting) {
    state.adoptedUserIds.push(input.userId);
  }
  state.cursor = pushed.cursor;
  state.lastSyncedAt = (input.now ?? new Date()).toISOString();
  return buildOutcome({ input, state, merged, pulled, pushed });
}
