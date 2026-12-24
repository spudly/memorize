import type { FC } from "react";
import { ProfilePage } from "@spudly/ui/pages";
import { MemorizeSettingsPage } from "@emindray/client/MemorizeSettingsPage";
import type { MemorizeStore, SyncController } from "@emindray/client";

import { useAuth, useAuthStore } from "../auth/AuthProvider";

import ExportSection from "./ExportSection";
import SignInScreen from "./SignInScreen";
import SyncSection from "./SyncSection";

/**
 * Settings tab host (#101; Account section #149 T2; sync #149 T3; export #149 T4):
 * the DS MemorizeSettingsPage renders no API-key section and takes
 * no key props (DS #439) — bring-your-own-key ended on native too.
 * Below it sits the Account section: signed out, the sign-in form;
 * signed in, the profile view (email + Sign out) plus — when a sync
 * controller exists — the sync block. While the session restore
 * settles, the section renders nothing.
 */
type Props = {
  store?: MemorizeStore | null;
  syncController?: SyncController | null;
};

const SettingsScreen: FC<Props> = ({ store = null, syncController = null }) => {
  const auth = useAuthStore();
  const { session, isLoading } = useAuth();

  return (
    <>
      <MemorizeSettingsPage />
      {store ? <ExportSection store={store} /> : null}
      {isLoading ? null : session ? (
        <>
          <ProfilePage
            email={session.user.email}
            onSignOut={() => {
              auth.signOut().catch(() => {
                // A failed sign-out leaves the session in place; the
                // profile stays rendered and the user can retry.
              });
            }}
          />
          {/* @spudly/ui 17.2.0's ProfilePage takes no rendered
              sections (its sections cross as data props only), so
              the host-rendered sync section now follows the page
              instead of sitting in its after-feedback slot. */}
          {syncController ? <SyncSection controller={syncController} /> : null}
        </>
      ) : (
        <SignInScreen />
      )}
    </>
  );
};

export default SettingsScreen;
