import { voiceWidgets } from "./voiceWidgets";

describe("voiceWidgets", () => {
  test("carries exactly the twenty widget voice bundles", () => {
    expect(Object.keys(voiceWidgets).sort()).toEqual(
      [
        "alert",
        "autocompletePicker",
        "backLink",
        "bulkSelectToolbar",
        "candidateList",
        "changedListBanner",
        "checkboxSelectList",
        "colorPickerField",
        "commentItem",
        "common",
        "consentBannerView",
        "fixedActionBanner",
        "installBannerView",
        "prevNextNav",
        "ratingForm",
        "ratingsCard",
        "secretRevealPanel",
        "selectField",
        "starRatingInput",
        "stepOverlay",
      ].sort(),
    );
  });

  test("the common bundle supplies the shared action labels", () => {
    expect(voiceWidgets.common).toEqual({
      cancelLabel: "Cancel",
      saveLabel: "Save",
      deleteLabel: "Delete",
      editLabel: "Edit",
      closeLabel: "Close",
      retryLabel: "Retry",
      loadingLabel: "Loading",
    });
  });

  test("navigation and banner bundles carry their labels", () => {
    expect(voiceWidgets.backLink).toEqual({ label: "Back" });
    expect(voiceWidgets.prevNextNav).toEqual({ backLabel: "Back", nextLabel: "Next" });
    expect(voiceWidgets.alert).toEqual({ dismissLabel: "Dismiss" });
    expect(voiceWidgets.consentBannerView).toEqual({
      acceptLabel: "Accept",
      declineLabel: "Decline",
    });
    expect(voiceWidgets.installBannerView).toEqual({ dismissLabel: "Dismiss install banner" });
  });

  test("count- and item-based labels are formatted from their arguments", () => {
    expect(voiceWidgets.bulkSelectToolbar.selectedLabel(3)).toBe("3 selected");
    expect(voiceWidgets.candidateList.activateAccessibilityLabel("Alma 32")).toBe(
      "Activate Alma 32",
    );
    expect(voiceWidgets.autocompletePicker.resultsAvailableLabel(1)).toBe("1 result available");
    expect(voiceWidgets.autocompletePicker.resultsAvailableLabel(2)).toBe("2 results available");
    expect(voiceWidgets.autocompletePicker.removeItemLabel("Flour")).toBe("Remove Flour");
  });

  test("the rating bundles format their value labels from their arguments", () => {
    expect(voiceWidgets.starRatingInput.ratedLabel(4)).toBe("Rated 4 out of 5 stars");
    expect(voiceWidgets.starRatingInput.rateLabel(5)).toBe("Rate 5 out of 5 stars");
    expect(voiceWidgets.colorPickerField.selectColorLabel("red")).toBe("Select color red");
    expect(voiceWidgets.ratingsCard.communityRatingLabel).toBe("Community rating");
    expect(voiceWidgets.ratingForm.title).toBe("How did it go?");
  });

  test("every static label across all bundles is a non-empty string", () => {
    const labels = Object.values(voiceWidgets).flatMap((bundle) =>
      Object.values(bundle).filter((value): value is string => typeof value === "string"),
    );
    expect(labels.length).toBeGreaterThan(30);
    expect(labels.every((label) => label.length > 0)).toBe(true);
  });
});
