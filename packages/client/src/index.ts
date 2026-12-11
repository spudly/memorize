// Public API of @emindray/client. Named re-exports (rather than `export *`) so
// bundlers can statically analyze the CommonJS dist output.

export type {
  AppData,
  AppSettings,
  DeletedVerse,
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

export type { KeyValueStorage, SyncState } from "./storage";
export {
  createEmptySyncState,
  DATA_KEY,
  LEGACY_SECRETS_KEY,
  LocalStore,
  SYNC_KEY,
} from "./storage";

export type {
  SyncClient,
  SyncOutcome,
  SyncPullResult,
  SyncPushPayload,
  SyncPushResult,
} from "./sync";
export { syncWithServer } from "./sync";
export type { DataExport } from "./dataExport";
export { buildDataExport, serializeDataExport } from "./dataExport";
export type { SyncSettings } from "./syncMerge";
export { mergeSettings, mergeVerseRecords, resolveTombstone } from "./syncMerge";
export { createHttpSyncClient } from "./syncClient";
export type { SyncController, SyncControllerDeps, SyncControllerState } from "./syncController";
export { createSyncController } from "./syncController";

export type { MemorizeActions, MemorizeState, MemorizeStore } from "./store";
export { createMemorizeStore } from "./store";

export { emindrayVoice } from "./voice";

export {
  CONSENT_URL,
  LEGAL_CONTACT_EMAIL,
  LEGAL_OPERATOR_NAME,
  PRIVACY_POLICY_URL,
  TERMS_URL,
  WEB_APP_BASE_URL,
} from "./legalUrls";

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
export {
  createAuthStore,
  createSupabaseAuthClient,
  createSupabaseClient,
  parseAuthEnv,
} from "./auth";
