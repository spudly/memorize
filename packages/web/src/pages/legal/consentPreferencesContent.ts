import type { LegalDocumentSection } from "@spudly/ui/pages";
import { LEGAL_OPERATOR_NAME } from "@emindray/client";

import { contactLink, list, paragraph, strong, text } from "./privacyPolicyHelpers";
import { consentPreferencesSectionsContinued } from "./consentPreferencesContentContinued";

/**
 * The Consent Preferences document (#202), as data for the
 * design system's LegalDocumentPage. Consent preferences only,
 * per Stephen's plan approval (2026-12-10): Emindray sells
 * nothing and shares nothing with advertisers, so there is no
 * Do-Not-Sell surface here — the page collects the choices that
 * actually exist, and says plainly which choices need no consent
 * because Emindray does not do the thing at all. Every claim
 * matches the Privacy Policy (#200).
 */
const consentPreferencesSectionsFirst: LegalDocumentSection[] = [
  {
    title: "Introduction",
    blocks: [
      paragraph(
        text(
          `Emindray is operated by ${LEGAL_OPERATOR_NAME} ("we", "us", or "our"). This page collects, in one place, the consent and privacy choices you have in the Emindray scripture memorization service on the web and mobile apps, and how to exercise each one.`,
        ),
      ),
      paragraph(
        text(
          "Emindray is local-first and collects very little, so most of your choices are built into how the service works rather than toggles on this page: nothing here is a switch you need to flip to stop tracking, because Emindray does not track you. The Privacy Policy describes what information we collect and why; this page is about your control over it.",
        ),
      ),
    ],
  },
  {
    title: "The choices you control",
    blocks: [
      list(
        [
          strong("Use Emindray without an account: "),
          text(
            "every memorization feature works locally on your device, and data you never sync never leaves it. An account is optional and is only needed for sync.",
          ),
        ],
        [
          strong("Account and sync: "),
          text(
            "sync happens only if you create an account, sign in, and sync is configured. Your verses, collections, and progress then sync between your devices through our server, over an encrypted connection. Signing out ends the session on that device; not signing in at all means nothing syncs.",
          ),
        ],
        [
          strong("Scripture search: "),
          text(
            "on the web, the words you type into full-library search are sent to the Gospel Engine scripture search service so it can return matching passages, with no account identity attached. If you prefer that nothing leave your device, the mobile apps search a built-in offline set and send nothing.",
          ),
        ],
        [
          strong("Export your data: "),
          text(
            "Settings can export your verses, deletion markers, and settings as a JSON file at any time, so your data is never locked in.",
          ),
        ],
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
    title: "What we do not do",
    blocks: [
      paragraph(
        text(
          "Some consent pages exist to let you opt out of practices the service engages in. These practices are not part of Emindray, so there is nothing to opt out of:",
        ),
      ),
      list(
        [text("no sale or sharing of personal information with advertisers or data brokers;")],
        [text("no advertising and no advertising trackers;")],
        [text("no analytics or crash-reporting services;")],
        [text("no cookies set by the app itself; and")],
        [text("no device permissions such as location, contacts, or camera access.")],
      ),
      paragraph(
        text(
          "If any of this ever changes, we will update this page and the Privacy Policy first, and any new practice that needs your consent will ask for it before it starts.",
        ),
      ),
    ],
  },
];

export const consentPreferencesSections: LegalDocumentSection[] = [
  ...consentPreferencesSectionsFirst,
  ...consentPreferencesSectionsContinued,
];
