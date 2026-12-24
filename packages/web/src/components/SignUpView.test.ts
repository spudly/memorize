/**
 * SignUpView tests for the web host (#149 T2), in the web
 * package's node:test style with the module-mock pattern: `react`
 * is doubled by a slot-based `useState` (so the view can be called
 * directly and re-called as the re-render), the DS SignUpPage and
 * the confirmation view's DS AuthConfirmationPage are doubled by
 * recording stand-ins (`@spudly/ui` pulls in react-native, which a
 * plain Node test process cannot parse), the auth store is a
 * recording fake behind a doubled AuthProvider module whose
 * session the test controls, the lib auth module (which reads
 * Vite's import.meta.env at load) is doubled with the real href
 * values, and Lingui's hook returns a pass-through i18n. The real
 * `useAuthAction` and the real EmailConfirmationView run.
 *
 * The contract pinned here: the view renders the DS page settled
 * with empty fields, no loading, no error, and the sign-in href;
 * typing crosses into the page's props on the re-render;
 * submitting asks the store to sign up with the trimmed email,
 * the password as typed, and the trimmed display name (or
 * undefined when the name is blank); a clean result with a
 * session fires the host's onSignedIn exactly once and stays on
 * the form; a clean result with no session (email confirmation
 * on) swaps the view to the confirmation page carrying the
 * check-your-email copy and the sign-in back href; an error
 * result surfaces the error on the form and does neither.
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

function SignUpPageStub(): null {
  return null;
}
function AuthConfirmationPageStub(): null {
  return null;
}

const signUpCalls: { email: string; password: string; displayName: string | undefined }[] = [];
let signUpResult: { error: string | null } = { error: null };
let sessionValue: { user: { id: string } } | null = null;
const fakeAuthStore = {
  signUp: (
    email: string,
    password: string,
    displayName?: string,
  ): Promise<{ error: string | null }> => {
    signUpCalls.push({ email, password, displayName });
    return Promise.resolve(signUpResult);
  },
  getState: (): { session: { user: { id: string } } | null } => ({ session: sessionValue }),
};

const passThroughI18n = {
  _: (descriptor: { message: string }): string => descriptor.message,
};

mock.module("@spudly/ui/pages", {
  exports: {
    SignUpPage: SignUpPageStub,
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

const { default: SignUpView } = await import("./SignUpView");
const { default: EmailConfirmationView } = await import("./EmailConfirmationView");

type TestElement = { type: unknown; props: PageProps };

const renderView = (onSignedIn?: () => void): TestElement => {
  cursor = 0;
  return SignUpView(onSignedIn ? { onSignedIn } : {}) as unknown as TestElement;
};

const resetSlots = (): void => {
  slots.length = 0;
  signUpCalls.length = 0;
  signUpResult = { error: null };
  sessionValue = null;
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the view renders the DS sign-up page settled: empty fields, no loading, no error", () => {
  resetSlots();
  const element = renderView();
  assert.equal(element.type, SignUpPageStub, "the view renders exactly the DS sign-up page");
  assert.equal(element.props.displayName, "");
  assert.equal(element.props.email, "");
  assert.equal(element.props.password, "");
  assert.equal(element.props.loading, false);
  assert.equal(element.props.error, null);
  assert.equal(element.props.signInHref, "/sign-in");
  assert.equal(typeof element.props.onDisplayNameChange, "function");
  assert.equal(typeof element.props.onEmailChange, "function");
  assert.equal(typeof element.props.onPasswordChange, "function");
  assert.equal(typeof element.props.onSubmit, "function");
  assert.deepEqual(signUpCalls, [], "nothing is sent before submit");
});

await test("typing crosses into the page's props on the re-render", () => {
  resetSlots();
  const first = renderView();
  (first.props.onDisplayNameChange as (value: string) => void)("  Ada Lovelace ");
  (first.props.onEmailChange as (value: string) => void)("  ada@example.com ");
  (first.props.onPasswordChange as (value: string) => void)("correct horse");
  const props = renderView().props;
  assert.equal(props.displayName, "  Ada Lovelace ", "the name crosses as typed (trimming waits for submit)");
  assert.equal(props.email, "  ada@example.com ");
  assert.equal(props.password, "correct horse");
});

await test("submitting signs up with the trimmed email and name, and a session fires onSignedIn once", async () => {
  resetSlots();
  sessionValue = { user: { id: "user-1" } };
  let signedInCount = 0;
  const onSignedIn = (): void => {
    signedInCount += 1;
  };
  const first = renderView(onSignedIn);
  (first.props.onDisplayNameChange as (value: string) => void)("  Ada Lovelace ");
  (first.props.onEmailChange as (value: string) => void)("  ada@example.com ");
  (first.props.onPasswordChange as (value: string) => void)("correct horse");
  const props = renderView(onSignedIn).props;
  (props.onSubmit as () => void)();
  assert.deepEqual(signUpCalls, [
    { email: "ada@example.com", password: "correct horse", displayName: "Ada Lovelace" },
  ]);
  const inFlight = renderView(onSignedIn);
  assert.equal(inFlight.props.loading, true, "loading is set while the sign-up is in flight");
  await flush();
  const settled = renderView(onSignedIn);
  assert.equal(settled.type, SignUpPageStub, "a session result stays on the form (no confirmation)");
  assert.equal(settled.props.loading, false);
  assert.equal(settled.props.error, null);
  assert.equal(signedInCount, 1, "onSignedIn fires exactly once on a session result");
});

await test("a clean result with no session swaps to the check-your-email confirmation, blank name as undefined", async () => {
  resetSlots();
  sessionValue = null;
  let signedInCount = 0;
  const onSignedIn = (): void => {
    signedInCount += 1;
  };
  const first = renderView(onSignedIn);
  (first.props.onDisplayNameChange as (value: string) => void)("   ");
  (first.props.onEmailChange as (value: string) => void)("ada@example.com");
  const props = renderView(onSignedIn).props;
  (props.onSubmit as () => void)();
  assert.deepEqual(signUpCalls, [
    { email: "ada@example.com", password: "", displayName: undefined },
  ]);
  await flush();
  const confirmation = renderView(onSignedIn);
  assert.equal(
    confirmation.type,
    EmailConfirmationView,
    "a sessionless result renders the confirmation view instead of the form",
  );
  assert.equal(confirmation.props.title, "Check your email");
  assert.equal(
    confirmation.props.body,
    "We emailed you a confirmation link. Confirm your account, then sign in.",
  );
  assert.equal(confirmation.props.backLabel, "Back to sign in");
  assert.equal(confirmation.props.backHref, "/sign-in", "the back href is the sign-in href");
  assert.equal(signedInCount, 0, "onSignedIn never fires without a session");
});

await test("an error result stays on the form with the error surfaced and no confirmation", async () => {
  resetSlots();
  signUpResult = { error: "User already registered" };
  let signedInCount = 0;
  const onSignedIn = (): void => {
    signedInCount += 1;
  };
  const props = renderView(onSignedIn).props;
  (props.onSubmit as () => void)();
  await flush();
  const settled = renderView(onSignedIn);
  assert.equal(settled.type, SignUpPageStub, "the form stays rendered");
  assert.equal(settled.props.loading, false);
  assert.equal(settled.props.error, "User already registered");
  assert.equal(signedInCount, 0);
});

await test("the view works with no onSignedIn callback on a session result", async () => {
  resetSlots();
  sessionValue = { user: { id: "user-1" } };
  const props = renderView().props;
  (props.onSubmit as () => void)();
  await flush();
  const settled = renderView();
  assert.equal(settled.type, SignUpPageStub);
  assert.equal(settled.props.loading, false);
  assert.equal(settled.props.error, null);
  assert.equal(signUpCalls.length, 1);
});
