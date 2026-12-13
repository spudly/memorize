import { voiceForms } from "./voiceForms";

describe("voiceForms", () => {
  test("carries exactly the fourteen form and panel voice bundles", () => {
    expect(Object.keys(voiceForms).sort()).toEqual(
      [
        "accessTokensPanel",
        "accountDataView",
        "authorDisplayView",
        "familySharingView",
        "feedbackPreferenceView",
        "forgotPasswordForm",
        "hiddenRecipesView",
        "nutritionGoalsForm",
        "resetPasswordForm",
        "showLessView",
        "signInForm",
        "signUpForm",
        "subscriptionView",
        "transferRecipesView",
      ].sort(),
    );
  });

  test("the sign-in form labels its fields and actions", () => {
    expect(voiceForms.signInForm).toEqual({
      emailLabel: "Email",
      passwordLabel: "Password",
      showPasswordLabel: "Show password",
      hidePasswordLabel: "Hide password",
      submitLabel: "Sign In",
      submitPendingLabel: "Signing in\u2026",
      createAccountLabel: "Create an account",
      forgotPasswordLabel: "Forgot password?",
    });
  });

  test("the sign-up form collects a name and points existing users back to sign-in", () => {
    expect(voiceForms.signUpForm.nameLabel).toBe("Your name");
    expect(voiceForms.signUpForm.submitLabel).toBe("Create Account");
    expect(voiceForms.signUpForm.submitPendingLabel).toBe("Creating account\u2026");
    expect(voiceForms.signUpForm.signInLabel).toBe("Already have an account? Sign in");
  });

  test("the password-reset forms label the request and the update", () => {
    expect(voiceForms.forgotPasswordForm.submitLabel).toBe("Send Reset Link");
    expect(voiceForms.forgotPasswordForm.backToSignInLabel).toBe("Back to sign in");
    expect(voiceForms.resetPasswordForm.passwordLabel).toBe("New password");
    expect(voiceForms.resetPasswordForm.submitLabel).toBe("Update password");
  });

  test("the nutrition goals form labels every goal field", () => {
    expect(voiceForms.nutritionGoalsForm.title).toBe("Daily nutrition goals");
    expect(voiceForms.nutritionGoalsForm.caloriesLabel).toBe("Calories");
    expect(voiceForms.nutritionGoalsForm.proteinLabel).toBe("Protein (g)");
    expect(voiceForms.nutritionGoalsForm.netCarbsLabel).toBe("Net carbs (g)");
    expect(voiceForms.nutritionGoalsForm.fatLabel).toBe("Fat (g)");
    expect(voiceForms.nutritionGoalsForm.saveLabel).toBe("Save goals");
  });

  test("the family sharing view formats its per-grant labels from their arguments", () => {
    expect(voiceForms.familySharingView.addedLabel("Dec 1, 2026")).toBe("Added Dec 1, 2026");
    expect(voiceForms.familySharingView.removeLabelFor("Katie")).toBe(
      "Remove family sharing for Katie",
    );
  });

  test("the show-less and hidden views format their per-recipe undo labels", () => {
    expect(voiceForms.showLessView.undoLabelFor("Tomato Soup")).toBe(
      "Undo show less for Tomato Soup",
    );
    expect(voiceForms.hiddenRecipesView.unhideLabelFor("Tomato Soup")).toBe("Unhide Tomato Soup");
  });

  test("every static label across all bundles is a non-empty string", () => {
    const labels = Object.values(voiceForms).flatMap((bundle) =>
      Object.values(bundle).filter((value): value is string => typeof value === "string"),
    );
    expect(labels.length).toBeGreaterThan(50);
    expect(labels.every((label) => label.length > 0)).toBe(true);
  });
});
