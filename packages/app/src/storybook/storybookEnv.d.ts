// Expo's process.env typing (expo-modules-core's global.d.ts) merges
// into NodeJS.ProcessEnv an ExpoProcessEnv whose index signature is
// `[key: string]: any`, so every undeclared EXPO_PUBLIC_* key resolves
// to `any` in the lint program (surfaced by the storybook 11 bump on
// Storybook.tsx's host/port reads). Declaring these two keys
// explicitly makes them `string | undefined` again — a named property
// wins over the inherited index signature — without touching the
// other env reads, which only compare against string literals.
declare global {
  namespace NodeJS {
    // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- declaration merging into NodeJS.ProcessEnv requires an interface, not a type alias
    interface ProcessEnv {
      EXPO_PUBLIC_STORYBOOK_WEBSOCKET_HOST?: string;
      EXPO_PUBLIC_STORYBOOK_WEBSOCKET_PORT?: string;
    }
  }
}

export {};
