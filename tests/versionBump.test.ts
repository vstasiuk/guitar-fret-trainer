import test from 'node:test';
import assert from 'node:assert/strict';
import { bumpVersion } from '../scripts/version-bump.mjs';

const pkg = { version: '0.4.0', name: 'test' };
const app = { expo: { android: { versionCode: 12 }, ios: { buildNumber: '10' } } };
test('patch is default and increments both build numbers without mutating inputs', () => {
  const result = bumpVersion(pkg, app);
  assert.equal(result.pkg.version, '0.4.1');
  assert.equal(result.app.expo.android.versionCode, 13);
  assert.equal(result.app.expo.ios.buildNumber, '11');
  assert.equal(pkg.version, '0.4.0');
  assert.equal(app.expo.android.versionCode, 12);
});
test('minor and major reset lower version components', () => {
  assert.equal(bumpVersion({ version: '1.2.3' }, app, 'minor').pkg.version, '1.3.0');
  assert.equal(bumpVersion({ version: '1.2.3' }, app, 'major').pkg.version, '2.0.0');
});
test('invalid inputs are rejected', () => {
  assert.throws(() => bumpVersion(pkg, app, 'invalid'));
  assert.throws(() => bumpVersion({ version: '1.2.3-beta' }, app));
  assert.throws(() => bumpVersion(pkg, { expo: { ...app.expo, ios: { buildNumber: 'invalid' } } }));
});
