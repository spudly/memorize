import type { FC } from "react";
import { MemorizeSettingsPage, ProfilePage } from "@spudly/ui";

import { useAuth, useAuthStore } from "../auth/AuthProvider";

import SignInScreen from "./SignInScreen";

/**
 * Settings tab host (#101; Account section #149 T2): the DS
 * MemorizeSettingsPage renders no API-key section and takes no key
 * props (DS #439) — bring-your-own-key ended on native too.
 *
 * Below it sits the Account section: signed out, the sign-in form
 * (with its create-account and forgot-password deep links); signed
 * in, the profile view with the user's email and Sign out. While
 * the initial session restore is settling, the section renders
 * nothing. Sync UI (sync now / last synced) belongs to tranche T3
 * and is deliberately absent here.
 */
type Props = Record<string, never>;

const SettingsScreen: FC<Props> = () => {
  const auth = useAuthStore();
  const { session, isLoading } = useAuth();

  return (
    <>
      <MemorizeSettingsPage />
      {isLoading ? null : session ? (
        <ProfilePage
          email={session.user.email}
          onSignOut={() => {
            auth.signOut().catch(() => {
              // A failed sign-out leaves the session in place; the
              // profile stays rendered and the user can retry.
            });
          }}
        />
      ) : (
        <SignInScreen />
      )}
    </>
  );
};

export default SettingsScreen;
