/**
 * Privacy-policy helper tests, in the web package's node:test style:
 * the span/block constructors the legal content modules compose, and
 * the shared contact link.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { contactLink, list, paragraph, strong, text } from "./privacyPolicyHelpers";

await test("text and strong build spans of their own type, carrying the value verbatim", () => {
  assert.deepEqual(text("We collect verses."), { type: "text", text: "We collect verses." });
  assert.deepEqual(strong("never sold"), { type: "strong", text: "never sold" });
  assert.deepEqual(text(""), { type: "text", text: "" });
});

await test("paragraph collects its spans in order, and allows none", () => {
  const first = text("a ");
  const second = strong("b");
  assert.deepEqual(paragraph(first, second), { type: "paragraph", spans: [first, second] });
  assert.deepEqual(paragraph(), { type: "paragraph", spans: [] });
});

await test("list collects each item's spans in order, and allows none", () => {
  const itemA = [text("one")];
  const itemB = [text("two "), strong("three")];
  assert.deepEqual(list(itemA, itemB), { type: "list", items: [itemA, itemB] });
  assert.deepEqual(list(), { type: "list", items: [] });
});

await test("contactLink is a mailto link labelled with the legal contact email", () => {
  assert.deepEqual(contactLink, {
    type: "link",
    label: "shuoink+emindraylegal@gmail.com",
    href: "mailto:shuoink+emindraylegal@gmail.com",
  });
});
