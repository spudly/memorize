import type { Voice } from "@spudly/ui/voice" with { "resolution-mode": "import" };

import { voiceWidgets } from "./voiceWidgets";
import { voiceForms } from "./voiceForms";
import { voiceRecipes } from "./voiceRecipes";
import { voicePages } from "./voicePages";

/**
 * The Emindray voice object: this app's instance of the DS typed
 * Voice slot system (DS #539), supplied once at each host's root
 * via <VoiceProvider voice={emindrayVoice}> (@spudly/ui 17.2.0).
 * The DS ships no default strings and useVoice() components throw
 * without a provider — the #189 Search-tab failure (see the host
 * note in packages/web/src/main.tsx). Slots for surfaces Emindray
 * renders carry this app's wording; the rest of the DS catalog
 * (Eciperay-only recipe surfaces) carries neutral placeholder
 * copy, as the DS fixture voice does.
 */
export const emindrayVoice: Voice = {
  ...voiceWidgets,
  ...voiceForms,
  ...voiceRecipes,
  ...voicePages,
};
