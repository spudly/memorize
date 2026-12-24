/**
 * Native SettingsScreen tests (#101), in the app package's Jest
 * style: the export section renders only with a store, the account
 * section renders nothing while the session restore settles, the
 * sign-in screen when signed out, and the profile (plus the sync
 * section only with a controller) when signed in — whose sign-out
 * invokes the auth store's signOut. Children and auth are mocked.
 */
import { MemorizeSettingsPage } from "@emindray/client/MemorizeSettingsPage";
import type { MemorizeStore, SyncController } from "@emindray/client";
import { ProfilePage } from "@spudly/ui/pages";
import type { ReactElement } from "react";
import * as React from "react";

import { useAuth, useAuthStore } from "../auth/AuthProvider";

import ExportSection from "./ExportSection";
import SettingsScreen from "./SettingsScreen";
import SignInScreen from "./SignInScreen";
import SyncSection from "./SyncSection";

jest.mock("@spudly/ui/pages", () => {
  function MockProfilePage(): null {
    return null;
  }
  return { __esModule: true, ProfilePage: MockProfilePage };
});

jest.mock("@emindray/client/MemorizeSettingsPage", () => {
  function MockMemorizeSettingsPage(): null {
    return null;
  }
  return { __esModule: true, MemorizeSettingsPage: MockMemorizeSettingsPage };
});

jest.mock("./ExportSection", () => {
  function MockExportSection(): null {
    return null;
  }
  return { __esModule: true, default: MockExportSection };
});

jest.mock("./SignInScreen", () => {
  function MockSignInScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockSignInScreen };
});

jest.mock("./SyncSection", () => {
  function MockSyncSection(): null {
    return null;
  }
  return { __esModule: true, default: MockSyncSection };
});

jest.mock("../auth/AuthProvider", () => ({
  useAuthStore: jest.fn(),
  useAuth: jest.fn(),
}));

const mockUseAuthStore = useAuthStore as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;

type ChildProps = {
  children?: unknown;
  email?: string;
  onSignOut?: () => void;
  store?: unknown;
  controller?: unknown;
};

const renderScreen = SettingsScreen as unknown as (props: {
  store?: MemorizeStore | null;
  syncController?: SyncController | null;
}) => ReactElement<ChildProps>;

const store = {} as unknown as MemorizeStore;
const syncController = {} as unknown as SyncController;

function authDouble(session: unknown, isLoading: boolean) {
  const signOut = jest.fn(() => Promise.resolve());
  mockUseAuthStore.mockReturnValue({ signOut });
  mockUseAuth.mockReturnValue({ session, isLoading });
  return { signOut };
}

function childElements(tree: ReactElement<ChildProps>): (ReactElement<ChildProps> | null)[] {
  const children = tree.props.children;
  const list = Array.isArray(children) ? children : [children];
  return list as (ReactElement<ChildProps> | null)[];
}

function findByType(
  tree: ReactElement<ChildProps>,
  type: unknown,
): ReactElement<ChildProps> | undefined {
  const walk = (node: unknown): ReactElement<ChildProps> | undefined => {
    if (typeof node !== "object" || node === null) {
      return undefined;
    }
    const element = node as ReactElement<ChildProps>;
    if (element.type === type) {
      return element;
    }
    const children = element.props.children;
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      const found = walk(child);
      if (found) {
        return found;
      }
    }
    return undefined;
  };
  return walk(tree);
}

describe("SettingsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the settings page and, with no store, no export section", () => {
    authDouble(null, true);
    const tree = renderScreen({});
    expect(tree.type).toBe(React.Fragment);
    const elements = childElements(tree);
    expect(elements[0]?.type).toBe(MemorizeSettingsPage);
    expect(elements[1]).toBeNull();
  });

  it("renders the export section with the store when one is given", () => {
    authDouble(null, true);
    const tree = renderScreen({ store });
    const exportSection = findByType(tree, ExportSection);
    expect(exportSection?.props.store).toBe(store);
  });

  it("renders nothing for the account section while the session restore settles", () => {
    authDouble(null, true);
    const tree = renderScreen({ store });
    const elements = childElements(tree);
    expect(elements[2]).toBeNull();
    expect(findByType(tree, SignInScreen)).toBeUndefined();
    expect(findByType(tree, ProfilePage)).toBeUndefined();
  });

  it("renders the sign-in screen for the account section when signed out", () => {
    authDouble(null, false);
    const tree = renderScreen({});
    expect(findByType(tree, SignInScreen)).toBeDefined();
    expect(findByType(tree, ProfilePage)).toBeUndefined();
  });

  it("renders the profile with the session email and no sync section without a controller", () => {
    authDouble({ user: { email: "user@example.com" } }, false);
    const tree = renderScreen({});
    const profile = findByType(tree, ProfilePage);
    expect(profile?.props.email).toBe("user@example.com");
    expect(profile?.props.onSignOut).toEqual(expect.any(Function));
    expect(findByType(tree, SyncSection)).toBeUndefined();
    expect(findByType(tree, SignInScreen)).toBeUndefined();
  });

  it("renders the sync section with the controller when signed in with one", () => {
    authDouble({ user: { email: "user@example.com" } }, false);
    const tree = renderScreen({ syncController });
    const syncSection = findByType(tree, SyncSection);
    expect(syncSection?.props.controller).toBe(syncController);
  });

  it("the profile's sign-out invokes the auth store's signOut", () => {
    const { signOut } = authDouble({ user: { email: "user@example.com" } }, false);
    const tree = renderScreen({});
    const profile = findByType(tree, ProfilePage);
    profile?.props.onSignOut?.();
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
