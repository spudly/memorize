import type { Meta, StoryObj } from "@storybook/react";

import { VerseSearchPage, type VerseSearchPageItem } from "./VerseSearchPage";

/**
 * Stories for the real VerseSearchPage component (#49), migrated
 * with the page under memorize #186 (DS #1137) into
 * @emindray/client (memorize #190) — not a
 * made-up page composition: this renders the same component the
 * Memorize app will consume, driven by fixture props. It succeeds
 * the HomeVerseSearch demo in Pages/Memorize (#44); that demo
 * fused this screen with the Verses tab and invented a
 * "Continue" section and recent-verse cards the real screen does
 * not have, so its composition does NOT carry over — the fixtures
 * below mirror the real screen's results (the demo data set's
 * verses, as the app's search returns them).
 *
 * The DS original passed a footer fixture to the page's
 * BigFooterShell; the host copy drops the shell and the
 * footer prop (see the component header), so the stories
 * pass no footer.
 *
 * The frame matches the other page stories: a phone viewport
 * (430×844) by default, so Chromatic screenshots are deterministic
 * and the fixed shell bounds the way it does on device. Theme
 * pinned to Quiet Dawn, Memorize's brand, like Pages/Memorize.
 */
const meta: Meta<typeof VerseSearchPage> = {
  title: "Pages/Memorize/VerseSearchPage",
  component: VerseSearchPage,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof VerseSearchPage>;

// Search results as the app's data source returns them: reference
// and full text per verse. The set answers the fixture query
// "charity" the way the demo set would.
const charityResults: VerseSearchPageItem[] = [
  {
    id: "moroni-7-47",
    reference: "Moroni 7:47",
    text: "But charity is the pure love of Christ, and it endureth forever; and whoso is found possessed of it at the last day, it shall be well with him.",
  },
  {
    id: "1-corinthians-13-4",
    reference: "1 Corinthians 13:4",
    text: "Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up.",
  },
  {
    id: "ether-12-34",
    reference: "Ether 12:34",
    text: "And now I know that this love which thou hast had for the children of men is charity; wherefore, except men shall have charity they cannot inherit that place which thou hast prepared in the mansions of thy Father.",
  },
];

const etherResult: VerseSearchPageItem[] = [
  {
    id: "ether-12-27",
    reference: "Ether 12:27",
    text: "And if men come unto me I will show unto them their weakness. I give unto men weakness that they may be humble; and my grace is sufficient for all men that humble themselves before me.",
  },
];


const noop = () => { /* noop */ };

/** Shared story props (#979 tranche 2): handlers and the idle search state. */
const searchBase = {
  onQueryChange: noop,
  onSearch: noop,
  isSearching: false,
  usingDemo: false,
  errorMessage: null,
  onAddVerse: noop,
};

export const Default: Story = {
  render: () => (
    <>
      <VerseSearchPage
        {...searchBase}
        query="charity"
        results={charityResults}
      />
    </>
  ),
};

export const WithAddedResult: Story = {
  // #242: a result already in the memorize list renders the
  // disabled "Added" confirmation instead of the Add button;
  // the other results keep the active button.
  render: () => (
    <>
      <VerseSearchPage
        {...searchBase}
        query="charity"
        results={charityResults.map((verse, index) =>
          index === 0 ? { ...verse, added: true } : verse,
        )}
      />
    </>
  ),
};

export const DemoMode: Story = {
  // No API key in the app: the demo-set notice renders above the
  // search row, and the screen waits for a first search.
  render: () => (
    <>
      <VerseSearchPage
        {...searchBase}
        query=""
        usingDemo
        results={[]}
      />
    </>
  ),
};

export const Searching: Story = {
  // A re-search in flight: the spinner renders above the list and
  // the previous search's results stay mounted under it.
  render: () => (
    <>
      <VerseSearchPage {...searchBase} query="Ether 12:27" isSearching results={etherResult} />
    </>
  ),
};

export const Error: Story = {
  // The app's fallback message for a failed search (a caught
  // error's own message crosses the same prop in production).
  render: () => (
    <>
      <VerseSearchPage {...searchBase} query="charity" errorMessage="Search failed" results={[]} />
    </>
  ),
};

export const NoResults: Story = {
  // A completed search with no matches (#287): the page renders
  // the no-results empty state so the user gets feedback; the
  // pre-search state (DemoMode) still renders no message.
  render: () => (
    <>
      <VerseSearchPage {...searchBase} query="xyz" results={[]} hasSearched
      />
    </>
  ),
};
