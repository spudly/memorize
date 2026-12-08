// Public API of @emindray/core. Named re-exports (rather than `export *`) so
// bundlers can statically analyze the CommonJS dist output.

export type {
  AppData,
  AppSettings,
  MemorizedVerse,
  ReviewOutcome,
  Verse,
  VerseStatus,
} from "@emindray/types";
export { createEmptyAppData, DATA_VERSION, DEFAULT_SETTINGS } from "@emindray/types";

export type { ScriptureDataSource } from "./scripture";
export {
  DemoDataSource,
  DEMO_VERSES,
  GospelEngineDataSource,
  isSameVerse,
  mapChapterResponse,
  mapGetResponse,
  mapSearchItem,
  mapVerseDetail,
  normalizeReference,
  parseReference,
  ScriptureApiError,
  suppliesMissingVerseIdentity,
} from "./scripture";

export {
  applyReview,
  dueVerses,
  markMemorized,
  nextReviewDate,
  REVIEW_INTERVALS_DAYS,
} from "./schedule";

export { BLANK_FRACTIONS, blankedIndices, gradeRound, tokenize } from "./drill";

export { finishDrill, persistDrillProgress } from "./drillFlow";

export type { SearchOutcome, SearchResultItem } from "./searchFlow";
export {
  errorMessageFor,
  findVerseById,
  runSearchFlow,
  saveVerseHandled,
  toSearchResultItems,
} from "./searchFlow";

export type { KeyValueStorage } from "./storage";
export { DATA_KEY, LEGACY_SECRETS_KEY, LocalStore } from "./storage";

export type { MemorizeActions, MemorizeState, MemorizeStore } from "./store";
export { createMemorizeStore } from "./store";

export type {
  AuthActionResult,
  AuthClientLike,
  AuthEnv,
  AuthSession,
  AuthState,
  AuthStore,
  AuthUser,
  SupabaseClientConfig,
} from "./auth";
export { createAuthStore, createSupabaseAuthClient, createSupabaseClient, parseAuthEnv } from "./auth";
