import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// The plugin is plain JS so Expo's prebuild loader can require it
// without a compile step; its transform is exported for this test.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- The plugin is plain JS loaded by Expo as CommonJS, so the test requires it directly.
const { patchAppDelegate } = require('./withAppDelegateSourceUrl.js') as {
  patchAppDelegate: (source: string) => string;
};

// Verbatim from the Expo SDK 58 prebuild template's AppDelegate.swift
// (ios/<App>/AppDelegate.swift) that fails under RN 0.89.
const TEMPLATE = `class ReactNativeDelegate: ExpoReactNativeFactoryDelegate {
  // Extension point for config-plugins

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    // needed to return the correct URL for expo-dev-client.
    bridge.bundleURL ?? bundleURL()
  }

  override func bundleURL() -> URL? {
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
  }
}
`;

describe('patchAppDelegate (#276)', () => {
  it('drops the removed sourceURL override and keeps bundleURL', () => {
    const patched = patchAppDelegate(TEMPLATE);
    assert.equal(patched.includes('sourceURL'), false);
    assert.match(patched, /override func bundleURL\(\) -> URL\?/);
  });

  it('is idempotent and leaves a source without the override untouched', () => {
    const source = 'class ReactNativeDelegate {}\n';
    assert.equal(patchAppDelegate(source), source);
    assert.equal(patchAppDelegate(patchAppDelegate(TEMPLATE)), patchAppDelegate(TEMPLATE));
  });
});
