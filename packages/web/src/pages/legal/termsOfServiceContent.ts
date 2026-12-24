import type { LegalDocumentSection } from "@spudly/ui/pages";
import { LEGAL_OPERATOR_NAME } from "@emindray/client";

import { list, paragraph, strong, text } from "./privacyPolicyHelpers";
import { termsOfServiceSectionsContinued } from "./termsOfServiceContentContinued";

/**
 * The Terms of Service document (#201), as data for the design
 * system's LegalDocumentPage, mirroring the structure of
 * Eciperay's termsOfServiceContent adapted to Emindray: accounts,
 * optional sync, and user content that is the user's own verses,
 * collections, and memorization progress. The final text is
 * Stephen's to approve on the PR before this ships.
 */
const termsOfServiceSectionsFirst: LegalDocumentSection[] = [
  {
    title: "Agreement to these terms",
    blocks: [
      paragraph(
        text(
          `Emindray is operated by ${LEGAL_OPERATOR_NAME} ("we", "us", or "our"). Emindray is not a registered legal entity. These Terms of Service ("Terms") govern your use of the Emindray scripture memorization service on the web and mobile apps (the "Service").`,
        ),
      ),
      paragraph(
        text(
          "By using the Service — with or without an account — you agree to these Terms. If you do not agree, do not use the Service. How we handle information is described in the Privacy Policy, which is part of these Terms by reference.",
        ),
      ),
    ],
  },
  {
    title: "The Service",
    blocks: [
      paragraph(
        text(
          "Emindray helps you memorize scripture: you save verses, organize them into collections, drill them, and track your learning and review progress.",
        ),
      ),
      list(
        [
          strong("Local-first: "),
          text(
            "the Service works on your device without an account. Your verses and progress are stored on your device.",
          ),
        ],
        [
          strong("Optional account and sync: "),
          text(
            "if you create an account and sign in, your verses, collections, and progress can sync between your devices through our server. Sync is optional; every memorization feature works locally.",
          ),
        ],
        [
          strong("Scripture search: "),
          text(
            "search helps you find passages to memorize. Scripture texts are provided for personal study and memorization.",
          ),
        ],
      ),
    ],
  },
  {
    title: "Accounts",
    blocks: [
      list(
        [
          strong("Eligibility: "),
          text(
            "you must be at least 13 years old to create an account. If you are under the age of majority where you live, you may use the Service only with a parent's or guardian's permission.",
          ),
        ],
        [
          strong("Your credentials: "),
          text(
            "you are responsible for keeping your sign-in credentials confidential and for all activity under your account. Tell us promptly if you believe your account has been compromised.",
          ),
        ],
        [
          strong("Accurate information: "),
          text("provide accurate account information and keep it up to date."),
        ],
        [
          strong("One person, one account: "),
          text("an account is for your own use and may not be transferred to someone else."),
        ],
      ),
    ],
  },
  {
    title: "Your content",
    blocks: [
      paragraph(
        text(
          "“Your content” means the verses you save (references and text), the collections you build, your notes, and your memorization and review progress.",
        ),
      ),
      list(
        [
          strong("You keep ownership: "),
          text(
            "your content belongs to you. These Terms do not give us any ownership of it.",
          ),
        ],
        [
          strong("Permission to operate the Service: "),
          text(
            "you grant us the limited permission needed to store, copy, transmit, and display your content solely to run the Service for you — storing it on your devices, syncing it between them when you sign in, and showing it back to you.",
          ),
        ],
        [
          strong("Your responsibility: "),
          text(
            "you are responsible for your content and for having the rights needed to save and use it in the Service.",
          ),
        ],
        [
          strong("Deleting your content: "),
          text(
            "you can delete verses and collections at any time, export your data from Settings, and ask us to delete your account and its synced data as described in the Privacy Policy.",
          ),
        ],
      ),
    ],
  },
];

export const termsOfServiceSections: LegalDocumentSection[] = [
  ...termsOfServiceSectionsFirst,
  ...termsOfServiceSectionsContinued,
];
