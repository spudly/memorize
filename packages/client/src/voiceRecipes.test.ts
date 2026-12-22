import { voiceRecipes } from "./voiceRecipes";

describe("voiceRecipes", () => {
  test("carries exactly the fourteen recipe voice bundles", () => {
    expect(Object.keys(voiceRecipes).sort()).toEqual(
      [
        "recipeImageCropView",
        "recipeImageView",
        "recipeIngredientLinkingView",
        "recipeIngredientLinksView",
        "recipeIngredientListView",
        "recipeIngredientRowView",
        "recipeIngredientsPanel",
        "recipeInstructionListView",
        "recipeInstructionRowView",
        "recipeOverviewPanel",
        "recipePendingImageView",
        "recipeReferencePickerView",
        "recipeTipRowView",
        "recipeTipsEditorView",
      ].sort(),
    );
  });

  test("the image view labels browsing, generation, and removal", () => {
    expect(voiceRecipes.recipeImageView.label).toBe("Recipe image");
    expect(voiceRecipes.recipeImageView.browseLabel).toBe("Browse images");
    expect(voiceRecipes.recipeImageView.generateLabel).toBe("Generate");
    expect(voiceRecipes.recipeImageView.removeLabel).toBe("Remove image");
  });

  test("the ingredient and instruction lists label their add actions", () => {
    expect(voiceRecipes.recipeIngredientListView.label).toBe("Ingredients");
    expect(voiceRecipes.recipeIngredientListView.addIngredientLabel).toBe("Add ingredient");
    expect(voiceRecipes.recipeInstructionListView.label).toBe("Instructions");
    expect(voiceRecipes.recipeInstructionListView.addInstructionLabel).toBe("Add instruction");
    expect(voiceRecipes.recipeTipsEditorView.label).toBe("Tips");
    expect(voiceRecipes.recipeTipsEditorView.addTipLabel).toBe("Add tip");
  });

  test("row views format their per-position labels from their arguments", () => {
    expect(voiceRecipes.recipeIngredientRowView.quantityLabel(2)).toBe("Ingredient 2 quantity");
    expect(voiceRecipes.recipeIngredientRowView.removeIngredientLabel(3)).toBe(
      "Remove ingredient 3",
    );
    expect(voiceRecipes.recipeInstructionRowView.stepLabel(4)).toBe("Step 4");
    expect(voiceRecipes.recipeInstructionRowView.removeStepLabel(4)).toBe("Remove step 4");
    expect(voiceRecipes.recipeTipRowView.tipLabel(1)).toBe("Tip 1");
    expect(voiceRecipes.recipeTipRowView.removeTipLabel(1)).toBe("Remove tip 1");
  });

  test("the linking views format their step summaries from their arguments", () => {
    expect(voiceRecipes.recipeIngredientLinksView.stepSummary(2, "flour, eggs")).toBe(
      "Step 2: flour, eggs",
    );
    expect(voiceRecipes.recipeIngredientLinksView.unreferencedWarning("flour")).toBe(
      "Not linked to any step: flour. Link them so cook mode does not miss them.",
    );
    expect(voiceRecipes.recipeIngredientLinkingView.heading(1, 3)).toBe("Step 1 of 3");
  });

  test("the overview and ingredients panels label servings and timing", () => {
    expect(voiceRecipes.recipeOverviewPanel).toEqual({
      servingsLabel: "Servings",
      prepLabel: "Prep",
      cookLabel: "Cook",
    });
    expect(voiceRecipes.recipeIngredientsPanel.servingsLabel).toBe("Servings");
    expect(voiceRecipes.recipeIngredientsPanel.increaseServingsLabel).toBe("Increase Servings");
    expect(voiceRecipes.recipeIngredientsPanel.substitutionsTitle).toBe("Substitutions");
  });

  test("every static label across all bundles is a non-empty string", () => {
    const labels = Object.values(voiceRecipes).flatMap((bundle) =>
      Object.values(bundle).filter((value): value is string => typeof value === "string"),
    );
    expect(labels.length).toBeGreaterThan(50);
    expect(labels.every((label) => label.length > 0)).toBe(true);
  });
});
