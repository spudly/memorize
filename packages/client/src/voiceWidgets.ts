import type { Voice } from "@spudly/ui/voice" with { "resolution-mode": "import" };

export const voiceWidgets: Pick<Voice, "common" | "commentItem" | "ratingsCard" | "candidateList" | "backLink" | "prevNextNav" | "bulkSelectToolbar" | "stepOverlay" | "secretRevealPanel" | "alert" | "fixedActionBanner" | "changedListBanner" | "autocompletePicker" | "checkboxSelectList" | "selectField" | "colorPickerField" | "starRatingInput" | "ratingForm" | "consentBannerView" | "installBannerView"> = {
  common: {
      cancelLabel: "Cancel",
      saveLabel: "Save",
      deleteLabel: "Delete",
      editLabel: "Edit",
      closeLabel: "Close",
      retryLabel: "Retry",
      loadingLabel: "Loading",
  },
  commentItem: {
      editLabel: "Edit",
      saveLabel: "Save",
      cancelLabel: "Cancel",
      deleteLabel: "Delete",
  },
  ratingsCard: {
      communityRatingLabel: "Community rating",
      noCommunityRatingsLabel: "No community ratings yet",
      yourRatingLabel: "Your rating",
      staleCommunityRatingHint: "Some community ratings were left on earlier recipe versions and count at half weight in the average.",
      staleViewerRatingHint: "Your rating was left on an earlier version of the recipe. Tap a star to update it for the current version.",
  },
  candidateList: {
      activateLabel: "Activate",
      activateAccessibilityLabel: (candidateLabel) => `Activate ${candidateLabel}`,
  },
  backLink: {
      label: "Back",
  },
  prevNextNav: {
      backLabel: "Back",
      nextLabel: "Next",
  },
  bulkSelectToolbar: {
      selectAllLabel: "Select all",
      clearSelectionLabel: "Clear selection",
      searchPlaceholder: "Search\u2026",
      selectedLabel: (count) => `${count} selected`,
  },
  stepOverlay: {
      doneLabel: "Done",
  },
  secretRevealPanel: {
      title: "Your secret",
      copyLabel: "Copy",
      hint: "Copy it now — it won't be shown again.",
      dismissLabel: "Dismiss",
  },
  alert: {
      dismissLabel: "Dismiss",
  },
  fixedActionBanner: {
      dismissLabel: "Dismiss",
  },
  changedListBanner: {
      revertLabel: "Revert",
  },
  autocompletePicker: {
      searchPlaceholder: "Search\u2026",
      searchLabel: "Search",
      searchingLabel: "Searching",
      noResultsMessage: "No results found.",
      resultsAvailableLabel: (count) => `${count} ${count === 1 ? "result" : "results"} available`,
      removeLabel: "Remove",
      removeItemLabel: (itemLabel) => `Remove ${itemLabel}`,
  },
  checkboxSelectList: {
      emptyMessage: "No items found.",
  },
  selectField: {
      placeholder: "Select\u2026",
      selectOptionLabel: "Select an option",
  },
  colorPickerField: {
      chooseColorLabel: "Choose a color",
      selectColorLabel: (color) => `Select color ${color}`,
  },
  starRatingInput: {
      label: "Star rating",
      ratedLabel: (value) => `Rated ${value} out of 5 stars`,
      rateLabel: (star) => `Rate ${star} out of 5 stars`,
  },
  ratingForm: {
      title: "How did it go?",
      notesPlaceholder: "Notes (optional)",
      secondaryLabel: "Skip",
      saveLabel: "Save",
  },
  consentBannerView: {
      acceptLabel: "Accept",
      declineLabel: "Decline",
  },
  installBannerView: {
      dismissLabel: "Dismiss install banner",
  },};
