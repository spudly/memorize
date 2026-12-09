---
"@emindray/web": patch
"@emindray/app": patch
---

Set up this host's own Storybooks (memorize #180, DS #1137 migration prerequisite): a web Storybook in packages/web (.storybook, @storybook/react-vite) and an on-device React Native Storybook in packages/app (.rnstorybook, @storybook/react-native, mounted from index.ts only when EXPO_PUBLIC_STORYBOOK_ENABLED=true), each with a starter SignInPage story, plus label-gated Chromatic workflows (chromatic.yml / chromatic-rn.yml) mirroring the design system's.
