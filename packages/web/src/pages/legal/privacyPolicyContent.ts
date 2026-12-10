import type { LegalDocumentSection } from "@spudly/ui";
import { LEGAL_OPERATOR_NAME } from "@emindray/client";

import { list, paragraph, strong, text } from "./privacyPolicyHelpers";
import { privacyPolicySectionsContinued } from "./privacyPolicyContentContinued";

/**
 * The Privacy Policy document (#200), as data for the design
 * system's LegalDocumentPage. Every claim here comes from the
 * practice audit recorded on the issue: Emindray is local-first
 * with optional sync, and has no analytics, no crash reporting,
 * no ads, and no cookies set by the app. The final text is
 * Stephen's to approve on the PR before this ships.
 */
const privacyPolicySectionsFirst: LegalDocumentSection[] = [
  {
    title: "Introduction",
    blocks: [
      paragraph(
        text(
          `Emindray is operated by ${LEGAL_OPERATOR_NAME} ("we", "us", or "our"). Emindray is not a registered legal entity. This Privacy Policy explains what information we collect through the Emindray scripture memorization service on the web and mobile apps, how we use it, and the choices you have.`,
        ),
      ),
      paragraph(
        text(
          "Emindray does not sell personal information, does not serve advertising, and does not use advertising trackers.",
        ),
      ),
    ],
  },
  {
    title: "Information we collect",
    blocks: [
      paragraph(text("Emindray is local-first: most data never leaves your device.")),
      list(
        [
          strong("Account information: "),
          text(
            "if you choose to create an account, your email address, password (handled only by our authentication provider — we never see or store it), and an optional display name.",
          ),
        ],
        [
          strong("Your verses and progress: "),
          text(
            "the verses you save (reference and full text), learning and memorized status, drill and review progress, settings, and deletion markers. These are stored on your device. Only if you sign in and sync is configured do they also sync, over an encrypted connection, to our server, where every record is tied to your account.",
          ),
        ],
        [
          strong("Scripture searches: "),
          text(
            "on the web, the words you type into full-library search are sent to the Gospel Engine scripture search service so it can return matching passages. No account identity is attached to a search. The mobile apps search a built-in offline set and send nothing.",
          ),
        ],
        [
          strong("Minimal technical data: "),
          text(
            "our hosting and infrastructure providers automatically record standard access logs (such as IP address, browser type, and timestamps) when your device connects to the service.",
          ),
        ],
      ),
      paragraph(
        text(
          "Emindray does not use analytics or crash-reporting services, does not set cookies of its own, and does not request device permissions such as location, contacts, or camera access.",
        ),
      ),
    ],
  },
  {
    title: "How we use information",
    blocks: [
      paragraph(text("We use the information above only to:")),
      list(
        [text("provide the memorization features — saving, drilling, and reviewing your verses;")],
        [text("authenticate your account and keep it secure;")],
        [text("sync your verses and progress between your devices when you sign in;")],
        [text("answer scripture searches; and")],
        [text("operate, secure, and troubleshoot the service.")],
      ),
    ],
  },
  {
    title: "Third-party services",
    blocks: [
      paragraph(
        text(
          "A small number of service providers process data on our behalf, only as needed to run Emindray:",
        ),
      ),
      list(
        [
          strong("Supabase "),
          text("— account authentication and the database that stores synced data."),
        ],
        [strong("Fly.io "), text("— hosts the sync server.")],
        [strong("Vercel "), text("— hosts the web app.")],
        [
          strong("Gospel Engine "),
          text("— receives scripture search queries from the web app, as described above."),
        ],
      ),
      paragraph(
        text("We do not share personal information with advertisers or data brokers."),
      ),
    ],
  },
];

export const privacyPolicySections: LegalDocumentSection[] = [
  ...privacyPolicySectionsFirst,
  ...privacyPolicySectionsContinued,
];
