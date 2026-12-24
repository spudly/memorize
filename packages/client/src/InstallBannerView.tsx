import { FixedActionBanner, Row, Text, TextLink } from "@spudly/ui/widgets";
import { useVoice } from "@spudly/ui/voice";

type InstallBannerViewLink = {
  label: string;
  /** The store destination (#248: an href, not a callback). */
  href: string;
};

export type InstallBannerViewProps = {
  /** The banner's message text, rendered before its inline app-store links. */
  message: string;
  /** The app-store links rendered inline after the message. */
  links: InstallBannerViewLink[];
  /** Called when the banner's dismiss action is pressed; the host records the dismissal and hides the banner. */
  onDismiss: () => void;
  /** Defaults to the voice object's installBannerView dismissLabel (#539). */
  dismissAriaLabel?: string;
  /**
   * How the banner attaches. Defaults to the FixedActionBanner
   * viewport pinning (#405) for direct use; pages that render the
   * banner as page chrome pass "flow" so it sits in the document
   * flow above the page header instead of overlaying it (#903).
   */
  pinning?: "container" | "viewport" | "flow";
};

/**
 * InstallBannerView (#438 Part 3): the mobile-app install
 * banner as a view — the top-pinned FixedActionBanner with
 * its message and inline app-store links and a dismiss
 * action — so hosts no longer import FixedActionBanner /
 * Text / TextLink to build the banner themselves (the
 * eciperay audit's coverage disposition for those specifiers).
 *
 * The store links navigate, so they cross as hrefs (#248);
 * dismissal is a bare intent the host records. Container
 * semantics (the host's region role and label) stay with the
 * host's own wrapper element, which needs no DS imports.
 *
 * Placement: copied from spudly/design-system
 * `src/views/shared/InstallBannerView.tsx` under memorize
 * #185 (DS #1137 copy-then-fix migration) into
 * @emindray/client with TabbedShellPage, the only migrated
 * page in this host that renders it. @spudly/ui does not
 * export views from its package root (views are internal to
 * the DS; only pages and widgets are public), so the view
 * copies into the host with its consumer instead of staying
 * behind the DS export. Its widgets (FixedActionBanner,
 * Row, Text, TextLink) and the voice hook stay on
 * @spudly/ui — all are package exports.
 */
export function InstallBannerView({
  message,
  links,
  onDismiss,
  dismissAriaLabel: dismissAriaLabelProp,
  pinning,
}: InstallBannerViewProps) {
  const voice = useVoice();
  const dismissAriaLabel = dismissAriaLabelProp ?? voice.installBannerView.dismissLabel;
  return (
    <FixedActionBanner
      position="top"
      {...(pinning === undefined ? null : { pinning })}
      message={
        <Row middle wrap gap="s">
          <Text>{message}</Text>
          {links.map((link) => (
            <TextLink key={link.href} href={link.href}>
              {link.label}
            </TextLink>
          ))}
        </Row>
      }
      onDismiss={onDismiss}
      dismissAriaLabel={dismissAriaLabel}
    />
  );
}
