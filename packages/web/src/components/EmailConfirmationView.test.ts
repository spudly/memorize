/**
 * EmailConfirmationView tests for the web host (#149 T2), in the
 * web package's node:test style with the module-mock pattern:
 * `@spudly/ui` is doubled by a recording stand-in for the DS
 * AuthConfirmationPage (the real package pulls in react-native,
 * which a plain Node test process cannot parse), and the view —
 * a hook-free thin host — is called directly and the element it
 * returns is inspected.
 *
 * The contract pinned here: the view renders exactly the DS
 * confirmation page, with all four props crossing unchanged —
 * the flow's title, body, back label, and back href.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import type { ReactNode } from "react";

function AuthConfirmationPageStub(): ReactNode {
  return null;
}

mock.module("@spudly/ui/pages", {
  exports: { AuthConfirmationPage: AuthConfirmationPageStub },
});

const { default: EmailConfirmationView } = await import("./EmailConfirmationView");

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

await test("the view renders the DS confirmation page with every prop crossing unchanged", () => {
  const tree = EmailConfirmationView({
    title: "Check your email",
    body: "We emailed you a password reset link.",
    backLabel: "Back to sign in",
    backHref: "/sign-in",
  }) as unknown as TestElement;
  assert.equal(tree.type, AuthConfirmationPageStub);
  assert.deepEqual(tree.props, {
    title: "Check your email",
    body: "We emailed you a password reset link.",
    backLabel: "Back to sign in",
    backHref: "/sign-in",
  });
});

await test("a different flow's copy crosses just as directly (no host-side rewriting)", () => {
  const tree = EmailConfirmationView({
    title: "Confirm your account",
    body: "Open the link we sent to finish signing up.",
    backLabel: "Back",
    backHref: "/sign-up",
  }) as unknown as TestElement;
  assert.equal(tree.type, AuthConfirmationPageStub);
  assert.deepEqual(tree.props, {
    title: "Confirm your account",
    body: "Open the link we sent to finish signing up.",
    backLabel: "Back",
    backHref: "/sign-up",
  });
});
