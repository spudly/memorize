/**
 * ResetPasswordView tests for the web host (#149 T2), in the web
 * package's node:test style with the module-mock pattern: `react`
 * is doubled by a slot-based `useState` (so the view can be called
 * directly and re-called as the re-render), the DS pages are
 * doubled by recording stand-ins (`@spudly/ui` pulls in
 * react-native, which a plain Node test process cannot parse), the
 * auth store is a recording fake behind a doubled AuthProvider
 * module, the lib auth module (which reads Vite's import.meta.env
 * at load) is doubled with the real href values, and Lingui's hook
 * returns a pass-through i18n. The real `useAuthAction` runs.
 *
 * The contract pinned here: before anything is sent the view
 * renders the DS ResetPasswordPage settled with an empty password,
 * no loading, and no error; submitting asks the store to update
 * the password to the one typed; a clean result swaps the view to
 * the DS AuthConfirmationPage carrying the password-updated copy
 * and the settings back href; an error result stays on the form
 * with the error surfaced and no confirmation.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import * as realReact from "react";

// --- Slot-based useState double ----------------------------------------

const slots: unknown[] = [];
let cursor = 0;

function stateDouble<T>(initial: T | (() => T)): [T, (next: T) => void] {
  const index = cursor;
  cursor += 1;
  if (!(index in slots)) {
    slots[index] = typeof initial === "function" ? (initial as () => T)() : initial;
  }
  const setState = (next: T): void => {
    slots[index] = next;
  };
  return [slots[index] as T, setState];
}

mock.module("react", {
  exports: { ...realReact, useState: stateDouble },
});

// --- Recording doubles ---------------------------------------------------

type PageProps = Record<string, unknown>;

function ResetPasswordPageStub(): null {
  return null;
}
function AuthConfirmationPageStub(): null {
  return null;
}

const updateCalls: string[] = [];
let updateResult: { error: string | null } = { error: null };
const fakeAuthStore = {
  updatePassword: (password: string): Promise<{ error: string | null }> => {
    updateCalls.push(password);
    return Promise.resolve(updateResult);
  },
};

const passThroughI18n = {
  _: (descriptor: { message: string }): string => descriptor.message,
};

mock.module("@spudly/ui/pages", {
  exports: {
    ResetPasswordPage: ResetPasswordPageStub,
    AuthConfirmationPage: AuthConfirmationPageStub,
  },
});
mock.module("@lingui/react", {
  exports: { useLingui: () => ({ i18n: passThroughI18n }) },
});
mock.module("../auth/AuthProvider.tsx", {
  exports: { useAuthStore: () => fakeAuthStore },
});
mock.module("../lib/auth.ts", {
  exports: {
    AUTH_HREFS: {
      signIn: "/sign-in",
      signUp: "/sign-up",
      forgotPassword: "/forgot-password",
      resetPassword: "/reset-password",
      settings: "/",
    },
  },
});

const { default: ResetPasswordView } = await import("./ResetPasswordView");

type TestElement = { type: unknown; props: PageProps };

const renderView = (): TestElement => {
  cursor = 0;
  return ResetPasswordView({}) as unknown as TestElement;
};

const resetSlots = (): void => {
  slots.length = 0;
  updateCalls.length = 0;
  updateResult = { error: null };
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the view renders the DS reset-password page settled: empty password, no loading, no error", () => {
  resetSlots();
  const element = renderView();
  assert.equal(element.type, ResetPasswordPageStub, "the form page renders before any update");
  assert.equal(element.props.password, "");
  assert.equal(element.props.loading, false);
  assert.equal(element.props.error, null);
  assert.equal(typeof element.props.onPasswordChange, "function");
  assert.equal(typeof element.props.onSubmit, "function");
  assert.deepEqual(updateCalls, [], "nothing is sent before submit");
});

await test("a clean update swaps the view to the confirmation page with the settings back href", async () => {
  resetSlots();
  const form = renderView();
  (form.props.onPasswordChange as (value: string) => void)("brand-new-password");
  const typed = renderView();
  assert.equal(typed.props.password, "brand-new-password", "the typed password crosses into the page");
  (typed.props.onSubmit as () => void)();
  assert.deepEqual(updateCalls, ["brand-new-password"]);
  const inFlight = renderView();
  assert.equal(inFlight.type, ResetPasswordPageStub, "the form stays up while the update is in flight");
  assert.equal(inFlight.props.loading, true);
  await flush();
  const confirmation = renderView();
  assert.equal(
    confirmation.type,
    AuthConfirmationPageStub,
    "a clean result renders the confirmation page instead of the form",
  );
  assert.equal(confirmation.props.title, "Password updated");
  assert.equal(
    confirmation.props.body,
    "Your password has been updated. You can keep using Emindray.",
  );
  assert.equal(confirmation.props.backLabel, "Back to settings");
  assert.equal(confirmation.props.backHref, "/", "the back href is the settings href");
});

await test("an error result stays on the form with the error surfaced and no confirmation", async () => {
  resetSlots();
  updateResult = { error: "Password should be at least 6 characters" };
  const form = renderView();
  (form.props.onSubmit as () => void)();
  await flush();
  const settled = renderView();
  assert.equal(settled.type, ResetPasswordPageStub, "the form stays rendered");
  assert.equal(settled.props.loading, false);
  assert.equal(settled.props.error, "Password should be at least 6 characters");
});
