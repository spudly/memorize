import { useState, type FC } from "react";
import { serializeDataExport, type MemorizeStore } from "@emindray/client";

import { i18n } from "../locales/i18n";

type Props = {
  store: MemorizeStore;
};

/**
 * Data export block (#149 T4), rendered in Settings for every
 * user — signed in or not, because the data is local first.
 * Web delivers the export as a JSON file download. The payload
 * comes from @emindray/client's builder, which picks fields
 * explicitly so no secret can ever be included. Built from plain
 * DOM elements with no styling, like SyncSection: all styling
 * lives in @spudly/ui (the no-page-styling rule).
 */
const ExportSection: FC<Props> = ({ store }) => {
  const [error, setError] = useState<string | null>(null);
  const title = i18n._({ id: "export.title", message: "Your data" });
  const handleExport = (): void => {
    try {
      const json = serializeDataExport(store.getState().data);
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "emindray-export.json";
      link.click();
      URL.revokeObjectURL(url);
      setError(null);
    } catch {
      setError(i18n._({ id: "export.failed", message: "Couldn't export your data. Try again." }));
    }
  };
  return (
    <section aria-label={title}>
      <h2>{title}</h2>
      <p>
        {i18n._({
          id: "export.description",
          message: "Save a copy of your verses and settings as JSON.",
        })}
      </p>
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" onClick={handleExport}>
        {i18n._({ id: "export.action", message: "Export my data" })}
      </button>
    </section>
  );
};

export default ExportSection;
