import type { LegalDocumentSection } from "@spudly/ui";

import { contactLink, list, paragraph, strong, text } from "./privacyPolicyHelpers";

/** Continuation of the Terms of Service document (#201): sections from Acceptable use onward. */
export const termsOfServiceSectionsContinued: LegalDocumentSection[] = [
  {
    title: "Acceptable use",
    blocks: [
      paragraph(text("You agree not to:")),
      list(
        [text("use the Service for any unlawful purpose or in violation of these Terms;")],
        [text("attempt to gain unauthorized access to the Service, another user's account, or the systems that run the Service;")],
        [text("interfere with or disrupt the Service, or probe, scan, or test its vulnerability except as permitted by law;")],
        [text("upload or sync content that is unlawful, infringing, or harmful, or that contains malware;")],
        [text("misrepresent your identity or affiliation when using the Service; or")],
        [text("use automated means to scrape or bulk-extract the Service or other users' content, other than your own export of your own data.")],
      ),
    ],
  },
  {
    title: "Intellectual property",
    blocks: [
      paragraph(
        text(
          "The Service itself — its software, design, and the content we provide through it, other than your content and scripture texts — belongs to us or our licensors and is protected by intellectual property laws. These Terms give you a personal, non-exclusive, non-transferable, revocable right to use the Service for your own scripture memorization; they do not transfer any other rights to you.",
        ),
      ),
      paragraph(
        text(
          "Scripture texts remain the property of their respective publishers and rights holders and are made available for personal study and memorization.",
        ),
      ),
    ],
  },
  {
    title: "Availability and changes to the Service",
    blocks: [
      paragraph(
        text(
          "We may change, suspend, or discontinue any part of the Service at any time, and we may set or change limits on storage, sync, or other features. We will try to give reasonable notice of changes that materially reduce core functionality, but the Service is provided without a guarantee of uninterrupted or error-free operation. Because Emindray is local-first, your on-device data remains on your device even if the Service is unavailable.",
        ),
      ),
    ],
  },
  {
    title: "Disclaimers and limitation of liability",
    blocks: [
      paragraph(
        text(
          "The Service is provided “as is” and “as available”, without warranties of any kind, whether express or implied, including fitness for a particular purpose, to the fullest extent permitted by law.",
        ),
      ),
      paragraph(
        text(
          "To the fullest extent permitted by law, we are not liable for any indirect, incidental, special, or consequential damages, or for any loss of data, arising from your use of or inability to use the Service. Keep your own copies of anything important: the export feature in Settings lets you save your verses and settings as a file at any time. Nothing in these Terms limits liability that cannot be limited under applicable law.",
        ),
      ),
    ],
  },
  {
    title: "Termination",
    blocks: [
      paragraph(
        text(
          "You may stop using the Service at any time and may delete your account by contacting us as described in the Privacy Policy. We may suspend or terminate your access if you materially violate these Terms or use the Service in a way that risks harm to the Service or other users. Sections of these Terms that by their nature should survive termination — including Your content, Intellectual property, Disclaimers and limitation of liability, and this section — survive it. Termination of your account does not delete data stored locally on your devices, which you control.",
        ),
      ),
    ],
  },
  {
    title: "Changes to these Terms",
    blocks: [
      paragraph(
        text(
          "We may update these Terms from time to time. When we do, we will revise the date at the top of this page. Continued use of the Service after a change takes effect means the updated Terms apply to you.",
        ),
      ),
    ],
  },
  {
    title: "Contact us",
    blocks: [
      paragraph(
        text("Questions about these Terms? Contact us at "),
        contactLink,
        text("."),
      ),
    ],
  },
];
