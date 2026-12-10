import type {
  LegalDocumentBlock,
  LegalDocumentSection,
  LegalDocumentSpan,
} from "@spudly/ui";
import { LEGAL_CONTACT_EMAIL, LEGAL_OPERATOR_NAME } from "@emindray/client";

const text = (value: string): LegalDocumentSpan => ({ type: "text", text: value });
const strong = (value: string): LegalDocumentSpan => ({ type: "strong", text: value });
const paragraph = (...spans: LegalDocumentSpan[]): LegalDocumentBlock => ({
  type: "paragraph",
  spans,
});
const list = (...items: LegalDocumentSpan[][]): LegalDocumentBlock => ({
  type: "list",
  items,
});
const contactLink: LegalDocumentSpan = {
  type: "link",
  label: LEGAL_CONTACT_EMAIL,
  href: `mailto:${LEGAL_CONTACT_EMAIL}`,
};

/**
 * The Privacy Policy document (#200), as data for the design
 * system's LegalDocumentPage. Every claim here comes from the
 * practice audit recorded on the issue: Emindray is local-first
 * with optional sync, and has no analytics, no crash reporting,
 * no ads, and no cookies set by the app. The final text is
 * Stephen's to approve on the PR before this ships.
 */
export const privacyPolicySections: LegalDocumentSection[] = [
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
