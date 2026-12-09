import { createEmptyAppData, type AppData, type MemorizedVerse, type Verse } from "@emindray/types";

import { applyReview, markMemorized } from "./schedule";
import { isSameVerse } from "./scripture";
import {
  LocalStore,
  upgradeLoadedAppData,
  withDeletionTombstone,
  withoutDeletionTombstone,
  type KeyValueStorage,
} from "./storage";
import { createLearningEntry, reconciledData, uniqueVerseToAdd } from "./storeEntries";
import type { MemorizeActions, MemorizeState, MemorizeStore } from "./storeTypes";

export type { MemorizeActions, MemorizeState, MemorizeStore } from "./storeTypes";

type StoreBox = {
  local: LocalStore;
  data: AppData;
  listeners: Set<() => void>;
  saveChain: Promise<void>;
};

function emitChange(box: StoreBox): void {
  for (const listener of box.listeners) {
    listener();
  }
}

// Saves are serialized through a chain. Storage backends do not
// promise ordering for concurrent writes (AsyncStorage on Android
// runs each write independently), and every save writes a FULL
// snapshot — an older snapshot landing after a newer one would
// silently revert it, e.g. a peek's progress save overwriting a
// completed drill (#91). Each queued save writes the current data
// at its turn, so the final write always holds the newest state;
// a failed save rejects its own caller but does not poison the
// chain for later saves.
function enqueueSave(box: StoreBox, save: () => Promise<void>): Promise<void> {
  const run = box.saveChain.then(save);
  box.saveChain = run.catch(() => {
    // A failed save rejects its own caller (via `run`) but must not
    // poison the chain — later saves still run at their turn.
  });
  return run;
}

const persistData = (box: StoreBox): Promise<void> =>
  enqueueSave(box, async () => {
    box.data = { ...box.data, updatedAt: new Date().toISOString() };
    await box.local.saveData(box.data);
    emitChange(box);
  });

const findStoredVerse = (box: StoreBox, id: string): MemorizedVerse | undefined =>
  box.data.verses.find((v) => v.verse.id === id);

async function updateStoredVerse(
  box: StoreBox,
  id: string,
  update: (v: MemorizedVerse) => MemorizedVerse,
): Promise<void> {
  if (!findStoredVerse(box, id)) return;
  box.data = {
    ...box.data,
    verses: box.data.verses.map((v) =>
      // Every per-verse mutation stamps the record's own updatedAt
      // (#149 T3): sync reconciles per record by this timestamp.
      v.verse.id === id ? { ...update(v), updatedAt: new Date().toISOString() } : v,
    ),
  };
  await persistData(box);
}

async function loadInitialData(box: StoreBox): Promise<void> {
  await box.local.clearLegacySecrets();
  const loaded = await box.local.loadData();
  if (loaded) box.data = upgradeLoadedAppData(loaded);
  emitChange(box);
}

function subscribeToStore(box: StoreBox, listener: () => void): () => void {
  box.listeners.add(listener);
  return () => box.listeners.delete(listener);
}

async function addVerseToStore(box: StoreBox, verse: Verse): Promise<void> {
  // Dedupe on verse identity, not id alone (see isSameVerse):
  // each chunk of a document is its own item (#79), so dedupe
  // compares the persisted per-chunk identity
  // — a different chunk of an already-saved document is NOT a
  // duplicate and stays addable below.
  const matchIndex = box.data.verses.findIndex((entry) => isSameVerse(entry.verse, verse));
  if (matchIndex !== -1) {
    // Legacy reconciliation (#79): see reconciledData.
    const next = reconciledData(box.data, matchIndex, verse);
    if (next) {
      box.data = next;
      await persistData(box);
    }
    return;
  }
  const verseToAdd = uniqueVerseToAdd(box.data, verse);
  // Re-adding a verse clears its tombstone (the add is the newer fact).
  box.data = withoutDeletionTombstone(
    { ...box.data, verses: [...box.data.verses, createLearningEntry(verseToAdd)] },
    verseToAdd.id,
  );
  await persistData(box);
}

async function removeVerseFromStore(box: StoreBox, id: string): Promise<void> {
  if (!findStoredVerse(box, id)) return;
  // Deletions leave a tombstone (#149 T3) so sync can propagate the
  // removal to the user's other devices — and recognise a record
  // whose progress postdates the deletion.
  box.data = withDeletionTombstone(
    { ...box.data, verses: box.data.verses.filter((v) => v.verse.id !== id) },
    id,
    new Date().toISOString(),
  );
  await persistData(box);
}

async function replaceAllData(box: StoreBox, next: AppData): Promise<void> {
  box.data = next;
  await enqueueSave(box, async () => {
    await box.local.saveData(box.data);
    emitChange(box);
  });
}

function createStoreActions(box: StoreBox): MemorizeActions {
  return {
    addVerse: (verse) => addVerseToStore(box, verse),
    removeVerse: (id) => removeVerseFromStore(box, id),
    setDrillProgress: (id, round, peeks) =>
      updateStoredVerse(box, id, (v) => ({ ...v, drillRound: round, drillPeeks: peeks })),
    completeDrill: (id, now = new Date()) =>
      updateStoredVerse(box, id, (v) => markMemorized(v, now)),
    recordReview: (id, outcome, now = new Date()) =>
      updateStoredVerse(box, id, (v) => applyReview(v, outcome, now)),
    replaceAll: (next) => replaceAllData(box, next),
  };
}

/**
 * Framework-agnostic app store. Persists every mutation through LocalStore and
 * notifies subscribers. No React / React Native dependency — the apps wrap it
 * (e.g. with useSyncExternalStore or a simple subscribe -> setState bridge).
 */
export function createMemorizeStore(storage: KeyValueStorage): MemorizeStore {
  const box: StoreBox = {
    local: new LocalStore(storage),
    data: createEmptyAppData(),
    listeners: new Set<() => void>(),
    saveChain: Promise.resolve(),
  };
  return {
    ready: loadInitialData(box),
    getState: (): MemorizeState => ({ data: box.data }),
    subscribe: (listener: () => void): (() => void) => subscribeToStore(box, listener),
    actions: createStoreActions(box),
  };
}
