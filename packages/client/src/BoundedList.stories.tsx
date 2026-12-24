import { View } from "react-native";
import type { Meta, StoryObj } from "@storybook/react";
import { Card, Text } from "@spudly/ui/widgets";

import { BoundedList } from "./BoundedList";

/**
 * Stories for BoundedList (#211 tranche 19) — the shared bounded
 * FlatList for the fixed (non-scrolling) page shells: `flex: 1`
 * bounding, the list-rendered row separator (8px by default, 12px
 * at `separator="md"`, none at `"none"`), and the optional header /
 * empty / footer slots the catalog lists use. The rows are
 * Memorize's verse references with their text, the data shape the
 * real consumers (VerseSearchPage, MemorizeReviewPage,
 * MyVersesPage) hand the list.
 *
 * The frame matches the other client stories: theme pinned to
 * Quiet Dawn, Memorize's brand. The list needs a bounded parent
 * to bound against — the page shells provide it in the app — so
 * each story renders it inside a fixed-height frame, the height
 * a phone viewport leaves a shell's list.
 */
const meta: Meta<typeof BoundedList> = {
  title: "Views/BoundedList",
  component: BoundedList,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof BoundedList>;

const frameStyle = { height: 480 } as const;

const verses = [
  "Ether 12:27",
  "Alma 32:21",
  "Moroni 7:47",
  "Mosiah 2:17",
  "Alma 37:37",
] as const;

function VerseRow({ reference }: { reference: string }) {
  return (
    <Card>
      <Text variant="subheading">{reference}</Text>
    </Card>
  );
}

/** The default list: rows in order, the 8px separator between them. */
export const Default: Story = {
  render: () => (
    <View style={frameStyle}>
      <BoundedList
        data={verses}
        keyExtractor={(reference) => reference}
        renderItem={({ item }) => <VerseRow reference={item} />}
      />
    </View>
  ),
};

/** The catalog rhythm: `separator="md"` (12px) and the page content inset. */
export const CardRhythm: Story = {
  render: () => (
    <View style={frameStyle}>
      <BoundedList
        data={verses}
        keyExtractor={(reference) => reference}
        renderItem={({ item }) => <VerseRow reference={item} />}
        separator="md"
        contentInset="page"
      />
    </View>
  ),
};

/** No rows: the empty slot renders instead (the catalog lists' empty state). */
export const Empty: Story = {
  render: () => (
    <View style={frameStyle}>
      <BoundedList
        data={[] as readonly string[]}
        keyExtractor={(reference) => reference}
        renderItem={({ item }) => <VerseRow reference={item} />}
        ListEmptyComponent={<Text variant="hint">No verses match.</Text>}
      />
    </View>
  ),
};
