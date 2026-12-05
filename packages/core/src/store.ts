import { createEmptyAppData, type AppData, type MemorizedVerse, type Verse } from "@memorize/types";

import { applyReview, markMemorized, nextReviewDate } from "./schedule";
import { isSameVerse, suppliesMissingVerseIdentity } from "./scripture";
import { LocalStore, type KeyValueStorage } from "./storage";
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
    verses: box.data.verses.map((v) => (v.verse.id === id ? update(v) : v)),
  };
  await persistData(box);
}

async function loadInitialData(box: StoreBox): Promise<void> {
  await box.local.clearLegacySecrets();
  const loaded = await box.local.loadData();
  if (loaded) box.data = loaded;
  emitChange(box);
}

function subscribeToStore(box: StoreBox, listener: () => void): () => void {
  box.listeners.add(listener);
  return () => box.listeners.delete(listener);
}

// A pre-chunkKey save matched by the bridge in isSameVerse has been
// VERIFIED as this chunk, so persist the incoming verse's source +
// chunk identity onto the stored entry — keeping its id and all
// progress — instead of leaving it key-less. Returns the reconciled
// data, or null when the incoming verse fills no field the stored
// verse lacks (persisting that no-op would advance updatedAt for
// no change in the data). Fields already on the stored verse are
// never overwritten.
function reconciledData(box: StoreBox, matchIndex: number, verse: Verse): AppData | null {
  const entry = box.data.verses[matchIndex];
  if (!entry || !suppliesMissingVerseIdentity(entry.verse, verse)) {
    return null;
  }
  const annotated: Verse = { ...entry.verse };
  if (annotated.chunkKey === undefined && verse.chunkKey !== undefined)
    annotated.chunkKey = verse.chunkKey;
  if (annotated.sourceType === undefined && verse.sourceType !== undefined)
    annotated.sourceType = verse.sourceType;
  if (annotated.sourceId === undefined && verse.sourceId !== undefined)
    annotated.sourceId = verse.sourceId;
  return {
    ...box.data,
    verses: box.data.verses.map((v, i) => (i === matchIndex ? { ...v, verse: annotated } : v)),
  };
}

// The incoming verse is a distinct item (its chunk identity matched
// no saved entry), but its id can still collide with a saved entry's
// id: source-less results carry the bare reference-slug id, and
// withUniqueIds only disambiguates WITHIN one response. Persist the
// new item under an unused id instead: duplicate ids give library
// cards duplicate React keys and make id-based progress updates and
// removal hit both entries. Existing entries keep their ids and
// progress untouched, and the new item's chunkKey is unchanged, so
// identity-based membership/dedupe is unaffected.
function uniqueVerseToAdd(box: StoreBox, verse: Verse): Verse {
  if (!box.data.verses.some((entry) => entry.verse.id === verse.id)) return verse;
  let suffix = 2;
  let candidate = `${verse.id}~${suffix}`;
  while (box.data.verses.some((entry) => entry.verse.id === candidate)) {
    suffix += 1;
    candidate = `${verse.id}~${suffix}`;
  }
  return { ...verse, id: candidate };
}

function createLearningEntry(verse: Verse): MemorizedVerse {
  const now = new Date();
  return {
    verse,
    status: "learning",
    addedAt: now.toISOString(),
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
    nextReviewAt: nextReviewDate(now, 0).toISOString(),
  };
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
    const next = reconciledData(box, matchIndex, verse);
    if (next) {
      box.data = next;
      await persistData(box);
    }
    return;
  }
  const verseToAdd = uniqueVerseToAdd(box, verse);
  box.data = { ...box.data, verses: [...box.data.verses, createLearningEntry(verseToAdd)] };
  await persistData(box);
}

async function removeVerseFromStore(box: StoreBox, id: string): Promise<void> {
  if (!findStoredVerse(box, id)) return;
  box.data = { ...box.data, verses: box.data.verses.filter((v) => v.verse.id !== id) };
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
