/**
 * ExportSection tests for the web host (#149 T4), in the web
 * package's node:test style with `react` doubled by a slot-based
 * `useState` (so the component can be called directly and
 * re-called as the re-render) and the browser download globals
 * (`document`, `URL.createObjectURL` / `revokeObjectURL`) doubled
 * with recording fakes. The i18n singleton and the client's real
 * `serializeDataExport` run for real, so the downloaded payload
 * is the builder's actual output for the store's data.
 *
 * The contract pinned here: the section is labelled by its
 * translated title and carries the description and the export
 * button with no alert while there is no error; clicking the
 * button serializes the store's current data, creates a JSON
 * blob URL, clicks a download link named `emindray-export.json`,
 * revokes the URL, and clears any earlier error; a serialization
 * failure instead surfaces the translated failure message as an
 * alert and downloads nothing.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import * as realReact from "react";
import { createEmptyAppData, type MemorizeStore } from "@emindray/client";

// --- Slot-based useState double ----------------------------------------

const slots: unknown[] = [];
let cursor = 0;

function stateDouble<T>(initial: T): [T, (next: T) => void] {
  const index = cursor;
  cursor += 1;
  if (!(index in slots)) {
    slots[index] = initial;
  }
  const setState = (next: T): void => {
    slots[index] = next;
  };
  return [slots[index] as T, setState];
}

mock.module("react", {
  exports: { ...realReact, useState: stateDouble },
});

const { default: ExportSection } = await import("./ExportSection");

// --- Recording browser-global doubles -----------------------------------

type FakeLink = {
  href: string;
  download: string;
  clicks: number;
  click: () => void;
};

const createdUrls: { blob: Blob; url: string }[] = [];
const revokedUrls: string[] = [];
const links: FakeLink[] = [];

const globals = globalThis as unknown as Record<string, unknown>;
const realCreateObjectURL = URL.createObjectURL.bind(URL);
const realRevokeObjectURL = URL.revokeObjectURL.bind(URL);
const realDocument = globals.document;

URL.createObjectURL = (blob: Blob): string => {
  const url = `blob:fake-${createdUrls.length}`;
  createdUrls.push({ blob, url });
  return url;
};
URL.revokeObjectURL = (url: string): void => {
  revokedUrls.push(url);
};
globals.document = {
  createElement: (tag: string): FakeLink => {
    assert.equal(tag, "a");
    const link: FakeLink = {
      href: "",
      download: "",
      clicks: 0,
      click: (): void => {
        link.clicks += 1;
      },
    };
    links.push(link);
    return link;
  },
};

// --- Tree helpers --------------------------------------------------------

type TestElement = {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
};

const renderSection = (store: MemorizeStore): TestElement => {
  cursor = 0;
  return ExportSection({ store }) as unknown as TestElement;
};

const childrenOf = (tree: TestElement): (TestElement | null)[] =>
  tree.props.children as (TestElement | null)[];

const buttonOf = (tree: TestElement): TestElement => {
  const button = childrenOf(tree).find((child) => child?.type === "button");
  assert.ok(button, "the section renders a button");
  return button;
};

const storeWithData = (): MemorizeStore =>
  ({
    getState: () => ({ data: createEmptyAppData() }),
  }) as unknown as MemorizeStore;

const failingStore = (): MemorizeStore =>
  ({
    getState: () => {
      throw new Error("store unavailable");
    },
  }) as unknown as MemorizeStore;

await test("the section renders its title, description, and export button with no alert", () => {
  slots.length = 0;
  const tree = renderSection(storeWithData());
  assert.equal(tree.type, "section");
  assert.equal(tree.props["aria-label"], "Your data");
  const [heading, description, alertSlot] = childrenOf(tree);
  assert.ok(heading, "the section renders a heading");
  assert.equal(heading.type, "h2");
  assert.equal(heading.props.children, "Your data");
  assert.ok(description, "the section renders a description");
  assert.equal(description.type, "p");
  assert.equal(description.props.children, "Save a copy of your verses and settings as JSON.");
  assert.equal(alertSlot, null, "no error, no alert");
  assert.equal(buttonOf(tree).props.children, "Export my data");
  assert.equal(buttonOf(tree).props.type, "button");
});

await test("clicking export downloads the serialized store data as emindray-export.json", async () => {
  slots.length = 0;
  createdUrls.length = 0;
  revokedUrls.length = 0;
  links.length = 0;
  const store = storeWithData();
  const tree = renderSection(store);
  const onClick = buttonOf(tree).props.onClick as () => void;
  onClick();
  assert.equal(createdUrls.length, 1);
  assert.equal(createdUrls[0]?.blob.type, "application/json");
  const created = createdUrls[0];
  assert.ok(created, "the export created one blob URL");
  const payload = await created.blob.text();
  const parsed = JSON.parse(payload) as {
    version: unknown;
    verses: unknown;
    deletedVerses: unknown;
    settings: unknown;
  };
  assert.equal(parsed.version, 1);
  assert.deepEqual(parsed.verses, []);
  assert.deepEqual(parsed.deletedVerses, []);
  assert.deepEqual(parsed.settings, createEmptyAppData().settings);
  assert.equal(links.length, 1);
  const link = links[0];
  assert.ok(link, "the export created one download link");
  assert.equal(link.href, created.url);
  assert.equal(link.download, "emindray-export.json");
  assert.equal(link.clicks, 1);
  assert.deepEqual(revokedUrls, [created.url]);
  const after = renderSection(store);
  assert.equal(childrenOf(after)[2], null, "a successful export leaves no alert");
});

await test("a serialization failure surfaces the failure alert and downloads nothing", () => {
  slots.length = 0;
  createdUrls.length = 0;
  links.length = 0;
  const tree = renderSection(failingStore());
  const onClick = buttonOf(tree).props.onClick as () => void;
  onClick();
  assert.equal(createdUrls.length, 0);
  assert.equal(links.length, 0);
  const after = renderSection(failingStore());
  const alert = childrenOf(after)[2] as TestElement;
  assert.equal(alert.type, "p");
  assert.equal(alert.props.role, "alert");
  assert.equal(alert.props.children, "Couldn't export your data. Try again.");
});

// Restore the real browser globals the doubles replaced.
URL.createObjectURL = realCreateObjectURL;
URL.revokeObjectURL = realRevokeObjectURL;
globals.document = realDocument;
