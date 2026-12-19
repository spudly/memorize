import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// The plugin is plain JS so Expo's prebuild loader can require it
// without a compile step; its transform is exported for this test.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- The plugin is plain JS loaded by Expo as CommonJS, so the test requires it directly.
const { patchMainActivity } = require('./withMainActivityFabric.js') as {
  patchMainActivity: (source: string) => string;
};

const TEMPLATE = `package com.emindray.app

import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity {
  fun delegate(): DefaultReactActivityDelegate {
    return DefaultReactActivityDelegate(this, "main", fabricEnabled)
  }
}
`;

describe('patchMainActivity (#276)', () => {
  it('drops the removed fabricEnabled import and passes literal true', () => {
    const patched = patchMainActivity(TEMPLATE);
    assert.equal(patched.includes('fabricEnabled'), false);
    assert.match(patched, /DefaultReactActivityDelegate\(this, "main", true\)/);
  });

  it('leaves a source without the reference untouched', () => {
    const source = 'class MainActivity {}\n';
    assert.equal(patchMainActivity(source), source);
  });
});
