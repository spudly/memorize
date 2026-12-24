import React from "react";
import ReactDOM from "react-dom/client";
import { VoiceProvider } from "@spudly/ui/voice";
import { emindrayVoice } from "@emindray/client";

import App from "./App";
// The Tamagui configuration CSS ships as a static per-brand file from
// the DS (#273, DS #1254/#1260) instead of being generated inline by
// TamaguiProvider on every load: importing it ahead of the app's own
// CSS lets Vite fold it into the content-hashed bundle stylesheet, and
// the TAMAGUI_DID_OUTPUT_CSS define in vite.config.ts stops the
// provider from also emitting the same block inline. (19.3.0 ships no
// generic styles.css export — the Emindray brand file is this app's.)
import "@spudly/ui/styles/emindray.css";
import "./index.css";
import { activateForClient } from "./locales/i18n";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root element");
}

// Activate the resolved locale (stored choice > Accept-Language /
// navigator.languages > en-US, #110) before first render so the
// initial paint is already localized. Activation is dynamic-import
// based and isomorphic — see src/locales/i18n.ts. If activation
// rejects (e.g. a catalog chunk fails to load), render anyway: the
// singleton already holds the en-US default, and a blank page is
// strictly worse than an unlocalized one.
const render = (): void => {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      {/* @spudly/ui 17.2.0 voice (DS #539): useVoice components
          (Alert, BackLink, auth pages) throw without this (#189). */}
      <VoiceProvider voice={emindrayVoice}>
        <App />
      </VoiceProvider>
    </React.StrictMode>,
  );
};
activateForClient().then(render, render);
