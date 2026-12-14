/**
 * Terms of Service content tests, in the web package's node:test style:
 * the composed document carries exactly its sections in order,
 * every section has blocks, and the closing Contact us section
 * ends with the shared legal contact link.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { termsOfServiceSectionsContinued } from "./termsOfServiceContentContinued";

await test("termsOfServiceSectionsContinued carries exactly its sections, in order", () => {
  assert.deepEqual(
    termsOfServiceSectionsContinued.map((section) => section.title),
    ["Acceptable use", "Intellectual property", "Availability and changes to the Service", "Disclaimers and limitation of liability", "Termination", "Changes to these Terms", "Contact us"],
  );
});

await test("every section of termsOfServiceSectionsContinued has at least one block, and every block is a paragraph or a list", () => {
  for (const section of termsOfServiceSectionsContinued) {
    assert.ok(section.blocks.length > 0, `section "${section.title}" has no blocks`);
    for (const block of section.blocks) {
      assert.ok(block.type === "paragraph" || block.type === "list", `unexpected block type in "${section.title}"`);
    }
  }
});

await test("the last section of termsOfServiceSectionsContinued is Contact us and carries the legal contact link", () => {
  const contact = termsOfServiceSectionsContinued[termsOfServiceSectionsContinued.length - 1];
  assert.equal(contact?.title, "Contact us");
  const spans = (contact?.blocks ?? []).flatMap((block) => (block.type === "paragraph" ? block.spans : []));
  const link = spans.find((span) => span.type === "link");
  assert.deepEqual(link, {
    type: "link",
    label: "shuoink+emindraylegal@gmail.com",
    href: "mailto:shuoink+emindraylegal@gmail.com",
  });
});
