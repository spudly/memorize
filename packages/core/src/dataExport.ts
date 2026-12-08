import type { AppData, AppSettings, DeletedVerse, MemorizedVerse } from "@emindray/types";

/**
 * Data export (#149 tranche T4): the user's escape hatch now that
 * the old external sync is retired — a portable JSON copy of their
 * own data. The payload is built by explicitly picking fields,
 * never by spreading the persisted blob, so any extra field on a
 * runtime object (a legacy key, a future secret) cannot leak into
 * an export: it is simply never copied here. AppData itself holds
 * no secrets (#101); this builder keeps that guarantee structural.
 */
export type DataExport = {
  version: 1;
  /** ISO-8601 timestamp of when this export was generated. */
  exportedAt: string;
  /** ISO-8601 timestamp of the last local mutation of the data. */
  updatedAt: string;
  verses: MemorizedVerse[];
  deletedVerses: DeletedVerse[];
  settings: AppSettings;
};

/** Pick only the exportable settings fields (see the module doc). */
function exportableSettings(settings: AppSettings): AppSettings {
  return { gospelEngineBaseUrl: settings.gospelEngineBaseUrl };
}

/**
 * Build the export payload from the current app data. Pure and
 * synchronous so both hosts (web download, native share sheet)
 * share exactly one payload shape — and one secrets guarantee.
 */
export function buildDataExport(data: AppData, exportedAt: Date = new Date()): DataExport {
  return {
    version: 1,
    exportedAt: exportedAt.toISOString(),
    updatedAt: data.updatedAt,
    verses: data.verses,
    deletedVerses: data.deletedVerses ?? [],
    settings: exportableSettings(data.settings),
  };
}

/** Serialize {@link buildDataExport} as pretty-printed JSON. */
export function serializeDataExport(data: AppData, exportedAt: Date = new Date()): string {
  return JSON.stringify(buildDataExport(data, exportedAt), null, 2);
}
