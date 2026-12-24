import { FixedActionBanner, TextLink } from "@spudly/ui/widgets";
import { useVoice } from "@spudly/ui/voice";

export type ConsentBannerViewProps = {
  /** The message up to the policy link. */
  messageBeforeLink: string;
  /** Text of the inline privacy-policy link inside the banner message (the link navigates to `linkHref`). */
  linkLabel: string;
  /** The privacy policy destination (#248: an href, not a callback). */
  linkHref: string;
  /** The message after the link ("" when the link ends the sentence). */
  messageAfterLink?: string;
  /** Called when Accept is pressed; the host records the consent choice and dismisses the banner. */
  onAccept: () => void;
  /** Called when Decline is pressed; the host records the declined choice and dismisses the banner. */
  onDecline: () => void;
  /** Defaults to the voice object's consentBannerView acceptLabel (#539). */
  acceptLabel?: string;
  /** Defaults to the voice object's consentBannerView declineLabel (#539). */
  declineLabel?: string;
};

/**
 * ConsentBannerView (#438 Part 3): the cookie / analytics
 * consent banner as a view — the FixedActionBanner with its
 * message composed from text around an inline privacy-policy
 * link and Decline / Accept actions — so hosts no longer
 * import FixedActionBanner / Text / TextLink to build the
 * banner themselves (the eciperay audit's coverage
 * disposition for those specifiers).
 *
 * The consent record and its side effects stay with the host;
 * the view reports the two intents. Container semantics (the
 * host's dialog role and label for the banner region) stay
 * with the host's own wrapper element, which needs no DS
 * imports. The policy link is a real link with an href: it
 * navigates (#248).
 *
 * Placement: copied from spudly/design-system
 * `src/views/shared/ConsentBannerView.tsx` under memorize
 * #185 (DS #1137 copy-then-fix migration) into
 * @emindray/client with TabbedShellPage, the only migrated
 * page in this host that renders it. @spudly/ui does not
 * export views from its package root (views are internal to
 * the DS; only pages and widgets are public), so the view
 * copies into the host with its consumer instead of staying
 * behind the DS export. Its widgets (FixedActionBanner,
 * TextLink) and the voice hook stay on @spudly/ui — all are
 * package exports.
 */
export function ConsentBannerView({
  messageBeforeLink,
  linkLabel,
  linkHref,
  messageAfterLink = "",
  onAccept,
  onDecline,
  acceptLabel: acceptLabelProp,
  declineLabel: declineLabelProp,
}: ConsentBannerViewProps) {
  const voice = useVoice();
  const acceptLabel = acceptLabelProp ?? voice.consentBannerView.acceptLabel;
  const declineLabel = declineLabelProp ?? voice.consentBannerView.declineLabel;
  return (
    <FixedActionBanner
      message={
        <>
          {messageBeforeLink} <TextLink href={linkHref}>{linkLabel}</TextLink>
          {messageAfterLink}
        </>
      }
      secondaryAction={{ label: declineLabel, onPress: onDecline }}
      primaryAction={{ label: acceptLabel, onPress: onAccept }}
    />
  );
}
