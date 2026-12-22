/// <reference types="@storybook/react-native/metro-env" />

// Metro's require.context, as used by the generated
// .rnstorybook/storybook.requires.ts: @storybook/react-native's
// metro-env types augment NodeJS.Require, but the `require` global in
// this program is declared by react-native's own types as the global
// NodeRequire interface (a bare call signature), so that augmentation
// never reaches the `require` the generated file calls — TS2339 on
// require.context, surfaced by the storybook 11 bump. Merge the same
// signature into NodeRequire here, reusing metro-env's own declaration.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- declaration merging into react-native's global NodeRequire requires an interface, not a type alias
interface NodeRequire {
  context: __MetroModuleApi.RequireFunction["context"];
}
