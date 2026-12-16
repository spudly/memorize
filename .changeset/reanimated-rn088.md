---
"@emindray/app": patch
---

Fix the Android release build failing with "[Reanimated] React Native 0.88.1 version is not compatible with Reanimated 4.1.7" (#232): bump react-native-reanimated from ~4.1.1 (resolving to 4.1.7, whose peer range is React Native 0.78–0.82) to ~4.7.2 — the minimal Reanimated line supporting React Native 0.88 (peer range 0.86–0.88) — and bump its required peer react-native-worklets from ^0.5.1 to ^0.13.3 (Reanimated 4.7.x requires worklets 0.13.x, whose peer range is also React Native 0.86–0.88). No user-visible change; this unblocks release finalization.
