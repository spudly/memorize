/**
 * SignInView tests for the web host (#149 T2), in the web
 * package's node:test style with the module-mock pattern: `react`
 * is doubled by a slot-based `useState` (so the view can be called
 * directly and re-called as the re-render), the DS SignInPage is
 * doubled by a recording stand-in (`@spudly/ui` pulls in
 * react-native, which a plain Node test process cannot parse), the
 * auth store is a recording fake behind a doubled AuthProvider
 * module, and the lib auth module (which reads Vite's
 * import.meta.env at load) is doubled with the real href values.
 * The real `useAuthAction` runs, so the submit plumbing — loading
 * in flight, the error surfacing, the success callback — is the
 * production code.
 *
 * The contract pinned here: the view renders the DS page settled
 * with empty credentials, no loading, no error, and the sign-up /
 * forgot-password hrefs; typing crosses into the page's props on
 * the re-render; submitting asks the store to sign in with the
 * trimmed email and the password as typed; a clean result fires
 * the host's onSignedIn exactly once; an error result surfaces
 * the error on the page and never fires it.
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

function SignInPageStub(): null {
  return null;
}

const signInCalls: { email: string; password: string }[] = [];
let signInResult: { error: string | null } = { error: null };
const fakeAuthStore = {
  signIn: (email: string, password: string): Promise<{ error: string | null }> => {
    signInCalls.push({ email, password });
    return Promise.resolve(signInResult);
  },
};

mock.module("@spudly/ui/pages", {
  exports: { SignInPage: SignInPageStub },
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

const { default: SignInView } = await import("./SignInView");

type TestElement = { type: unknown; props: PageProps };

const renderView = (onSignedIn?: () => void): PageProps => {
  cursor = 0;
  const element = SignInView(onSignedIn ? { onSignedIn } : {}) as unknown as TestElement;
  assert.equal(element.type, SignInPageStub, "the view renders exactly the DS sign-in page");
  return element.props;
};

const resetSlots = (): void => {
  slots.length = 0;
  signInCalls.length = 0;
  signInResult = { error: null };
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the view renders the DS sign-in page settled: empty credentials, no loading, no error", () => {
  resetSlots();
  const props = renderView();
  assert.equal(props.email, "");
  assert.equal(props.password, "");
  assert.equal(props.loading, false);
  assert.equal(props.error, null);
  assert.equal(props.signUpHref, "/sign-up");
  assert.equal(props.forgotPasswordHref, "/forgot-password");
  assert.equal(typeof props.onEmailChange, "function");
  assert.equal(typeof props.onPasswordChange, "function");
  assert.equal(typeof props.onSubmit, "function");
  assert.deepEqual(signInCalls, [], "nothing is sent before submit");
});

await test("typing crosses into the page's props on the re-render", () => {
  resetSlots();
  const first = renderView();
  (first.onEmailChange as (value: string) => void)("  ada@example.com ");
  (first.onPasswordChange as (value: string) => void)("correct horse");
  const props = renderView();
  assert.equal(props.email, "  ada@example.com ", "the email crosses as typed (trimming waits for submit)");
  assert.equal(props.password, "correct horse");
});

await test("submitting signs in with the trimmed email and the password as typed, then fires onSignedIn once", async () => {
  resetSlots();
  let signedInCount = 0;
  const onSignedIn = (): void => {
    signedInCount += 1;
  };
  const first = renderView(onSignedIn);
  (first.onEmailChange as (value: string) => void)("  ada@example.com ");
  (first.onPasswordChange as (value: string) => void)("correct horse");
  const props = renderView(onSignedIn);
  (props.onSubmit as () => void)();
  assert.deepEqual(signInCalls, [{ email: "ada@example.com", password: "correct horse" }]);
  const inFlight = renderView(onSignedIn);
  assert.equal(inFlight.loading, true, "loading is set while the sign-in is in flight");
  await flush();
  const settled = renderView(onSignedIn);
  assert.equal(settled.loading, false);
  assert.equal(settled.error, null);
  assert.equal(signedInCount, 1, "onSignedIn fires exactly once on a clean result");
});

await test("an error result surfaces the error on the page and never fires onSignedIn", async () => {
  resetSlots();
  signInResult = { error: "Invalid login credentials" };
  let signedInCount = 0;
  const onSignedIn = (): void => {
    signedInCount += 1;
  };
  const props = renderView(onSignedIn);
  (props.onSubmit as () => void)();
  await flush();
  const settled = renderView(onSignedIn);
  assert.equal(settled.loading, false);
  assert.equal(settled.error, "Invalid login credentials");
  assert.equal(signedInCount, 0);
});

await test("the view works with no onSignedIn callback", async () => {
  resetSlots();
  const props = renderView();
  (props.onSubmit as () => void)();
  await flush();
  const settled = renderView();
  assert.equal(settled.loading, false);
  assert.equal(settled.error, null);
  assert.equal(signInCalls.length, 1);
});
