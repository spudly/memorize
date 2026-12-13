import { emindrayVoice } from "./voice";
import { voiceForms } from "./voiceForms";
import { voicePages } from "./voicePages";
import { voiceRecipes } from "./voiceRecipes";
import { voiceWidgets } from "./voiceWidgets";

describe("emindrayVoice", () => {
  test("is exactly the four voice bundles merged, with no slots added or dropped", () => {
    expect(emindrayVoice).toEqual({
      ...voiceWidgets,
      ...voiceForms,
      ...voiceRecipes,
      ...voicePages,
    });
  });

  test("carries one slot from each bundle, by reference", () => {
    expect(emindrayVoice.common).toBe(voiceWidgets.common);
    expect(emindrayVoice.signInForm).toBe(voiceForms.signInForm);
    expect(emindrayVoice.recipeImageView).toBe(voiceRecipes.recipeImageView);
    expect(emindrayVoice.signInPage).toBe(voicePages.signInPage);
  });

  test("the widget bundle supplies the shared action labels", () => {
    expect(emindrayVoice.common.cancelLabel).toBe("Cancel");
    expect(emindrayVoice.common.saveLabel).toBe("Save");
    expect(emindrayVoice.backLink.label).toBe("Back");
  });

  test("the form bundle supplies the auth form labels", () => {
    expect(emindrayVoice.signInForm.emailLabel).toBe("Email");
  });
});
