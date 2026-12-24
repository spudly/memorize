import type { FC } from "react";
import { AuthConfirmationPage } from "@spudly/ui/pages";

type Props = {
  title: string;
  body: string;
  backLabel: string;
  backHref: string;
};

/**
 * The web auth flows' shared confirmation surface (#149 T2): the
 * DS AuthConfirmationPage with the flow's copy — used after sign-up
 * and after a password-reset request, both of which continue from
 * the user's inbox.
 */
const EmailConfirmationView: FC<Props> = ({ title, body, backLabel, backHref }) => {
  return <AuthConfirmationPage title={title} body={body} backLabel={backLabel} backHref={backHref} />;
};

export default EmailConfirmationView;
