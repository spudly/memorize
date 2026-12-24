/**
 * SettingsTab tests for the web host (#101 / #149), in the web
 * package's node:test style with the module-mock pattern: the tab
 * is called directly and the fragment it returns is inspected.
 * Every rendered surface is doubled by a stand-in — the DS
 * ProfilePage and the client's MemorizeSettingsPage (`@spudly/ui`
 * and the client pages pull in react-native, which a plain Node
 * test process cannot parse), the sibling ExportSection /
 * SignInView / SyncSection hosts, and the AuthProvider module
 * behind a configurable fake auth state and a recording auth
 * store — so the composition logic itself (which sections render
 * for which session state) runs for real.
 *
 * The contract pinned here: the settings page always renders;
 * the export section renders only when a store exists; while the
 * session restore settles the account section renders nothing;
 * signed out it renders the sign-in view; signed in it renders
 * the profile page with the session email and a sign-out handler
 * that calls the auth store (a rejected sign-out is swallowed),
 * plus the sync section only when a sync controller exists.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import type { MemorizeStore, SyncController } from "@emindray/client";

// --- Recording stand-ins -------------------------------------------------

function MemorizeSettingsPageStub(): null {
  return null;
}
function ProfilePageStub(): null {
  return null;
}
function ExportSectionStub(): null {
  return null;
}
function SignInViewStub(): null {
  return null;
}
function SyncSectionStub(): null {
  return null;
}

type AuthState = {
  session: { user: { email: string } } | null;
  isLoading: boolean;
};

let authState: AuthState = { session: null, isLoading: false };
const signOutCalls: string[] = [];
let signOutBehavior: () => Promise<void> = () => Promise.resolve();
const fakeAuthStore = {
  signOut: (): Promise<void> => {
    signOutCalls.push("signOut");
    return signOutBehavior();
  },
};

mock.module("@spudly/ui/pages", {
  exports: { ProfilePage: ProfilePageStub },
});
mock.module("@emindray/client/MemorizeSettingsPage", {
  exports: { MemorizeSettingsPage: MemorizeSettingsPageStub },
});
mock.module("../auth/AuthProvider.tsx", {
  exports: {
    useAuthStore: () => fakeAuthStore,
    useAuth: () => authState,
  },
});
mock.module("./ExportSection.tsx", {
  exports: { default: ExportSectionStub },
});
mock.module("./SignInView.tsx", {
  exports: { default: SignInViewStub },
});
mock.module("./SyncSection.tsx", {
  exports: { default: SyncSectionStub },
});

const { default: SettingsTab } = await import("./SettingsTab");

type TestElement = { type: unknown; props: Record<string, unknown> & { children?: unknown } };

const fakeStore = { marker: "store" } as unknown as MemorizeStore;
const fakeController = { marker: "controller" } as unknown as SyncController;

const renderTab = (
  props: { store?: MemorizeStore | null; syncController?: SyncController | null },
): (TestElement | null)[] => {
  const tree = SettingsTab(props) as unknown as TestElement;
  const children = tree.props.children;
  assert.ok(Array.isArray(children), "the tab renders a fragment of sections");
  return children as (TestElement | null)[];
};

const profileOf = (account: TestElement): TestElement => {
  const accountChildren = account.props.children as TestElement[];
  const profile = accountChildren[0];
  assert.ok(profile, "the profile page renders in the account section");
  return profile;
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("while the session restore settles, only the settings page (and export, with a store) render", () => {
  authState = { session: null, isLoading: true };
  const bare = renderTab({});
  assert.equal(bare.length, 3);
  assert.equal(bare[0]?.type, MemorizeSettingsPageStub);
  assert.equal(bare[1], null, "no export section without a store");
  assert.equal(bare[2], null, "the account section renders nothing while loading");

  const withStore = renderTab({ store: fakeStore });
  const exportEl = withStore[1];
  assert.ok(exportEl);
  assert.equal(exportEl.type, ExportSectionStub);
  assert.equal((exportEl.props as { store: unknown }).store, fakeStore);
  assert.equal(withStore[2], null);
});

await test("signed out, the account section is the sign-in view", () => {
  authState = { session: null, isLoading: false };
  const children = renderTab({ store: fakeStore });
  assert.equal(children[0]?.type, MemorizeSettingsPageStub);
  assert.equal(children[1]?.type, ExportSectionStub);
  assert.equal(children[2]?.type, SignInViewStub, "the sign-in form is the signed-out account section");
});

await test("signed in without a sync controller, the profile renders with the session email and no sync section", async () => {
  authState = { session: { user: { email: "ada@example.com" } }, isLoading: false };
  signOutCalls.length = 0;
  signOutBehavior = () => Promise.resolve();
  const children = renderTab({ store: fakeStore, syncController: null });
  const account = children[2];
  assert.ok(account, "the signed-in account fragment renders");
  const accountChildren = account.props.children as TestElement[];
  const profile = profileOf(account);
  assert.equal(profile.type, ProfilePageStub);
  assert.equal(profile.props.email, "ada@example.com");
  assert.equal(accountChildren[1], null, "no sync section without a controller");

  (profile.props.onSignOut as () => void)();
  await flush();
  assert.deepEqual(signOutCalls, ["signOut"], "the profile's sign-out reaches the auth store");
});

await test("signed in with a sync controller, the sync section follows the profile with the controller", () => {
  authState = { session: { user: { email: "ada@example.com" } }, isLoading: false };
  const children = renderTab({ store: fakeStore, syncController: fakeController });
  const account = children[2];
  assert.ok(account);
  const accountChildren = account.props.children as (TestElement | null)[];
  assert.equal(profileOf(account).type, ProfilePageStub);
  const syncEl = accountChildren[1];
  assert.ok(syncEl, "the sync section renders");
  assert.equal(syncEl.type, SyncSectionStub);
  assert.equal((syncEl.props as { controller: unknown }).controller, fakeController);
});

await test("a rejected sign-out is swallowed — the press does not throw", async () => {
  authState = { session: { user: { email: "ada@example.com" } }, isLoading: false };
  signOutBehavior = () => Promise.reject(new Error("network down"));
  const children = renderTab({});
  const account = children[2];
  assert.ok(account);
  (profileOf(account).props.onSignOut as () => void)();
  await flush();
  assert.deepEqual(signOutCalls, ["signOut", "signOut"]);
});
