import type { LegalDocumentSection } from "@spudly/ui/pages";

import { contactLink, list, paragraph, strong, text } from "./privacyPolicyHelpers";

/** Continuation of the Consent Preferences document (#202): sections from Changing your choices onward. */
export const consentPreferencesSectionsContinued: LegalDocumentSection[] = [
  {
    title: "Changing your choices",
    blocks: [
      paragraph(text("You can change your mind at any time:")),
      list(
        [
          strong("Stop syncing: "),
          text("sign out on a device to end its session, and that device stops syncing."),
        ],
        [
          strong("Remove the local copy: "),
          text("clear the app's or browser's storage to remove the data stored on that device."),
        ],
        [
          strong("Take your data with you: "),
          text("export from Settings before you delete anything, if you want to keep a copy."),
        ],
        [
          strong("Delete the account entirely: "),
          text("email us and we will delete your account and its synced data, as described in the Privacy Policy."),
        ],
      ),
      paragraph(
        text(
          "Changes apply going forward: signing out or deleting synced data does not change copies you exported or data still stored locally on a device you control, which you can clear yourself at any time.",
        ),
      ),
    ],
  },
  {
    title: "Changes to this page",
    blocks: [
      paragraph(
        text(
          "We may update this page from time to time, for example if a new feature gives you a new choice. When we do, we will revise the date at the top of this page.",
        ),
      ),
    ],
  },
  {
    title: "Contact us",
    blocks: [
      paragraph(
        text("Questions about your choices or your data? Contact us at "),
        contactLink,
        text("."),
      ),
    ],
  },
];
