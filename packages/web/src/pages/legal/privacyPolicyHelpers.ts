import type { LegalDocumentBlock, LegalDocumentSpan } from "@spudly/ui/pages";
import { LEGAL_CONTACT_EMAIL } from "@emindray/client";

export const text = (value: string): LegalDocumentSpan => ({ type: "text", text: value });
export const strong = (value: string): LegalDocumentSpan => ({ type: "strong", text: value });
export const paragraph = (...spans: LegalDocumentSpan[]): LegalDocumentBlock => ({
  type: "paragraph",
  spans,
});
export const list = (...items: LegalDocumentSpan[][]): LegalDocumentBlock => ({
  type: "list",
  items,
});
export const contactLink: LegalDocumentSpan = {
  type: "link",
  label: LEGAL_CONTACT_EMAIL,
  href: `mailto:${LEGAL_CONTACT_EMAIL}`,
};
