import { voicePages } from "./voicePages";

describe("voicePages", () => {
  test("carries exactly the thirteen page and panel voice bundles", () => {
    expect(Object.keys(voicePages).sort()).toEqual(
      [
        "feedbackPage",
        "forgotPasswordPage",
        "legalDocumentPage",
        "manualEntryPage",
        "nutritionPanel",
        "payPage",
        "recipeCommentsView",
        "recipeExportPickerView",
        "recipeSharingView",
        "resetPasswordPage",
        "routeErrorPage",
        "signInPage",
        "signUpPage",
      ].sort(),
    );
  });

  test("the auth pages carry their headings", () => {
    expect(voicePages.signInPage).toEqual({ heading: "Welcome back" });
    expect(voicePages.signUpPage).toEqual({ heading: "Create account" });
    expect(voicePages.forgotPasswordPage.heading).toBe("Reset password");
    expect(voicePages.forgotPasswordPage.description).toBe(
      "We'll send a reset link to your email.",
    );
    expect(voicePages.resetPasswordPage.heading).toBe("New password");
  });

  test("the recipe page slots label comments, sharing, and export", () => {
    expect(voicePages.recipeCommentsView.title).toBe("Comments");
    expect(voicePages.recipeCommentsView.emptyMessage).toBe("No comments yet");
    expect(voicePages.recipeCommentsView.postLabel).toBe("Post comment");
    expect(voicePages.recipeSharingView.title).toBe("Sharing");
    expect(voicePages.recipeSharingView.copyShareLinkLabel).toBe("Copy share link");
    expect(voicePages.recipeExportPickerView.emptyMessage).toBe("No recipes to export yet.");
    expect(voicePages.recipeExportPickerView.exportPendingLabel).toBe("Exporting…");
  });

  test("the feedback and route-error pages carry their copy", () => {
    expect(voicePages.feedbackPage.title).toBe("Feedback");
    expect(voicePages.feedbackPage.submitLabel).toBe("Submit feedback");
    expect(voicePages.feedbackPage.submittedMessage).toBe("Thanks — we got your feedback.");
    expect(voicePages.routeErrorPage.notFoundTitle).toBe("Page not found");
    expect(voicePages.routeErrorPage.errorTitle).toBe("Something went wrong");
    expect(voicePages.routeErrorPage.homeLabel).toBe("Go to the home page");
  });

  test("the legal document page formats its last-updated label from its argument", () => {
    expect(voicePages.legalDocumentPage.lastUpdatedLabel("Dec 1, 2026")).toBe(
      "Last updated: Dec 1, 2026",
    );
  });

  test("the nutrition panel labels its facts", () => {
    expect(voicePages.nutritionPanel.titleLabel).toBe("Nutrition Facts");
    expect(voicePages.nutritionPanel.caloriesLabel).toBe("Calories");
    expect(voicePages.nutritionPanel.factLabels.protein).toBe("Protein");
    expect(voicePages.nutritionPanel.factLabels.sodium).toBe("Sodium");
    expect(voicePages.nutritionPanel.factLabels.netCarbs).toBe("Net Carbs");
  });

  test("every static label across all bundles is a non-empty string", () => {
    const labels = Object.values(voicePages).flatMap((bundle) =>
      Object.values(bundle).filter((value): value is string => typeof value === "string"),
    );
    expect(labels.length).toBeGreaterThan(30);
    expect(labels.every((label) => label.length > 0)).toBe(true);
  });
});
