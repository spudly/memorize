/**
 * Privacy Policy content tests, in the web package's node:test style:
 * the composed document carries exactly its sections in order,
 * every section has blocks, and the closing Contact us section
 * ends with the shared legal contact link.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { privacyPolicySections } from "./privacyPolicyContent";

await test("privacyPolicySections carries exactly its sections, in order", () => {
  assert.deepEqual(
    privacyPolicySections.map((section) => section.title),
    ["Introduction", "Information we collect", "How we use information", "Third-party services", "Retention and security", "Your choices", "Children", "Changes to this policy", "Contact us"],
  );
});

await test("every section of privacyPolicySections has at least one block, and every block is a paragraph or a list", () => {
  for (const section of privacyPolicySections) {
    assert.ok(section.blocks.length > 0, `section "${section.title}" has no blocks`);
    for (const block of section.blocks) {
      assert.ok(block.type === "paragraph" || block.type === "list", `unexpected block type in "${section.title}"`);
    }
  }
});

await test("the last section of privacyPolicySections is Contact us and carries the legal contact link", () => {
  const contact = privacyPolicySections[privacyPolicySections.length - 1];
  assert.equal(contact?.title, "Contact us");
  const spans = (contact?.blocks ?? []).flatMap((block) => (block.type === "paragraph" ? block.spans : []));
  const link = spans.find((span) => span.type === "link");
  assert.deepEqual(link, {
    type: "link",
    label: "shuoink+emindraylegal@gmail.com",
    href: "mailto:shuoink+emindraylegal@gmail.com",
  });
});
