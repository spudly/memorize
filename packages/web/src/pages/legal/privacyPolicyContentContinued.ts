import type { LegalDocumentSection } from "@spudly/ui/pages";

import { contactLink, list, paragraph, strong, text } from "./privacyPolicyHelpers";

/** Continuation of the Privacy Policy document (#200): sections from Retention onward. */
export const privacyPolicySectionsContinued: LegalDocumentSection[] = [
  {
    title: "Retention and security",
    blocks: [
      paragraph(
        text(
          "Data stored on your device stays there until you delete it or clear the app's storage. Synced data is kept while your account is active, so it remains available on your devices. When you delete a verse, the deletion is recorded so the verse is removed across your synced devices.",
        ),
      ),
      paragraph(
        text(
          "We protect accounts with authenticated, per-user access controls and encrypt data in transit. No method of transmission or storage is completely secure, and we cannot guarantee absolute security.",
        ),
      ),
    ],
  },
  {
    title: "Your choices",
    blocks: [
      list(
        [
          strong("Use Emindray without an account: "),
          text("every memorization feature works locally on your device; an account is only needed for sync."),
        ],
        [
          strong("Export your data: "),
          text("Settings can export your verses, deletion markers, and settings as a JSON file at any time."),
        ],
        [strong("Sign out or clear local data: "), text("signing out ends the session on that device, and clearing the app's or browser's storage removes the local copy.")],
        [
          strong("Delete your account and synced data: "),
          text("email us at "),
          contactLink,
          text(" and we will delete your account and its synced data."),
        ],
      ),
    ],
  },
  {
    title: "Children",
    blocks: [
      paragraph(
        text(
          "Emindray is a general-audience service and is not directed to children under 13. We do not knowingly collect personal information from children under 13; if you believe a child under 13 has created an account, contact us at ",
        ),
        contactLink,
        text(" and we will delete it."),
      ),
    ],
  },
  {
    title: "Changes to this policy",
    blocks: [
      paragraph(
        text(
          "We may update this Privacy Policy from time to time. When we do, we will revise the date at the top of this page. Continued use of Emindray after a change takes effect means the updated policy applies to you.",
        ),
      ),
    ],
  },
  {
    title: "Contact us",
    blocks: [
      paragraph(
        text("Questions about this policy or your data? Contact us at "),
        contactLink,
        text("."),
      ),
    ],
  },
];
