/**
 * Story fixture for the migrated MemorizationSessionPage
 * stories (memorize #181; consolidated into @emindray/client
 * under memorize #190): a copy of the design system's
 * memorize footer fixture, so the host stories render the
 * page inside the same footer shell the DS stories used.
 */
import type { BigFooterData } from "@spudly/ui";

export const memorizeFooterFixture: BigFooterData = {
  brand: { label: "Memorize", href: "/" },
  columns: [
    {
      title: "Product",
      links: [
        { label: "My verses", href: "/my-verses" },
        { label: "Search verses", href: "/search" },
        { label: "Review", href: "/review" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
      ],
    },
  ],
  storeLinks: [
    { label: "Download on the App Store", href: "/app-store" },
    { label: "Get it on Google Play", href: "/google-play" },
  ],
  socialLinks: [
    { label: "Memorize on YouTube", href: "/social/youtube", icon: "youtube" },
    { label: "Memorize on GitHub", href: "/social/github", icon: "github" },
  ],
};
