import React from "react";
import ReactDOM from "react-dom/client";
import { VoiceProvider } from "@spudly/ui";
import { emindrayVoice } from "@emindray/client";

import App from "./App";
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
