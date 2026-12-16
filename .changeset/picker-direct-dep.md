---
"@emindray/app": patch
---

Fix the Android release build failing with "Could not find component config for native component" for @react-native-picker/picker (#240): declare @react-native-picker/picker (^2.13.1, resolving to the already-installed 2.13.4) as a direct dependency of @emindray/app. It previously arrived only transitively via @spudly/ui, so React Native 0.88 codegen/autolinking — which discovers libraries from the app package's direct dependencies — never registered its codegenConfig (name "rnpicker", components in ./js, including RNCAndroidDialogPicker), and the release bundle step (:app:createBundleReleaseJsAndAssets) threw in @react-native/codegen's throwIfConfigNotfound. No user-visible change; this unblocks release finalization.
