/**
 * ForgotPasswordView tests for the web host (#149 T2), in the web
 * package's node:test style with the module-mock pattern: the DS
 * page and the confirmation view's DS page are doubled by
 * recording stand-ins (`@spudly/ui` pulls in react-native, which
 * a plain Node test process cannot parse), the auth store is a
 * recording fake behind a doubled AuthProvider module, the lib
 * auth module (which reads Vite's import.meta.env at load) is
 * doubled with the real href values, and Lingui's hook returns a
 * pass-through i18n. The view and the real `useAuthAction` then
 * run under a server render.
 *
 * The contract pinned here is what a server render can observe:
 * before anything is sent, the view renders the DS
 * ForgotPasswordPage with an empty email, no loading, no error,
 * and the sign-in href; submitting calls the store's
 * resetPassword with the (trimmed) current email — the
 * confirmation state itself is state-driven and needs a DOM
 * renderer, so it is not observable here.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";

type StubProps = Record<string, unknown> & { children?: ReactNode };

const pageCapture = new Map<string, StubProps>();
function ForgotPasswordPageStub(props: StubProps): ReactNode {
  pageCapture.set("props", props);
  return createElement("div", null, "forgot-password-page");
}

function AuthConfirmationPageStub(): ReactNode {
  return null;
}

const resetCalls: string[] = [];
const fakeAuthStore = {
  resetPassword: (email: string): Promise<{ error: string | null }> => {
    resetCalls.push(email);
    return Promise.resolve({ error: null });
  },
};

const passThroughI18n = {
  _: (descriptor: { message: string }): string => descriptor.message,
};

mock.module("@spudly/ui/pages", {
  exports: {
    ForgotPasswordPage: ForgotPasswordPageStub,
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

const { default: ForgotPasswordView } = await import("./ForgotPasswordView");

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the view renders the DS forgot-password page settled: empty email, no loading, no error", () => {
  pageCapture.clear();
  resetCalls.length = 0;
  const html = renderToString(createElement(ForgotPasswordView));
  assert.match(html, /forgot-password-page/);
  const props = pageCapture.get("props");
  assert.ok(props, "the DS page was rendered");
  assert.equal(props.email, "");
  assert.equal(props.loading, false);
  assert.equal(props.error, null);
  assert.equal(props.signInHref, "/sign-in");
  assert.equal(typeof props.onEmailChange, "function");
  assert.equal(typeof props.onSubmit, "function");
  assert.deepEqual(resetCalls, [], "nothing is sent before submit");
});

await test("submitting asks the auth store to reset the password for the current email", async () => {
  pageCapture.clear();
  resetCalls.length = 0;
  renderToString(createElement(ForgotPasswordView));
  const props = pageCapture.get("props");
  assert.ok(props, "the DS page was rendered");
  const onSubmit = props.onSubmit as () => void;
  onSubmit();
  await flush();
  assert.deepEqual(resetCalls, [""], "the current (empty, trimmed) email crosses to the store");
});
