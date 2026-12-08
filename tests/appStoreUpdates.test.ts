import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAppStoreUpdate, isNewerVersion } from '../src/appStoreUpdates.ts';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
const id = '6842631835';
const bundle = 'app.frettrainer.guitar';
const listing = (version: string) => ({ resultCount: 1, results: [{ trackId: Number(id), bundleId: bundle, version }] });
const lookup = (body: unknown, status = 200): typeof fetch => async () =>
  new Response(JSON.stringify(body), { status });

test('production store URLs target Guitar Note Quest', () => {
  assert.equal(config.ios.appStoreUrl, 'https://apps.apple.com/app/id' + id);
  assert.equal(config.android.playStoreUrl, 'https://play.google.com/store/apps/details?id=' + config.android.package);
  assert.equal(config.ios.bundleIdentifier, bundle);
  assert.equal(config.android.package, bundle);
});

test('versions compare numerically and never offer a downgrade', () => {
  assert.equal(isNewerVersion('1.10.0', '1.9.9'), true);
  assert.equal(isNewerVersion('1.0', '1.0.0'), false);
  assert.equal(isNewerVersion('0.5.4', '1.0.0'), false);
  assert.throws(() => isNewerVersion('1.0.beta', '1.0.0'));
  assert.throws(() => isNewerVersion('9999999999999999999', '1.0.0'));
});

test('lookup uses correct ID, region and cache-busting timestamp', async () => {
  const result = await checkAppStoreUpdate('1.0.0', id, bundle, 'UA', async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.origin, 'https://itunes.apple.com');
    assert.equal(url.searchParams.get('id'), id);
    assert.equal(url.searchParams.get('country'), 'ua');
    assert.ok(url.searchParams.get('t'));
    assert.ok(init?.signal);
    return new Response(JSON.stringify(listing('1.1.0')));
  });
  assert.equal(result, 'available');
});

test('unpublished, equal and older versions are distinct from available', async () => {
  const check = (body: unknown) => checkAppStoreUpdate('1.0.0', id, bundle, null, lookup(body));
  assert.equal(await check({ resultCount: 0, results: [] }), 'unpublished');
  assert.equal(await check(listing('1.0.0')), 'latest');
  assert.equal(await check(listing('0.5.4')), 'latest');
});

test('malformed, unrelated and HTTP error responses are not reported as latest', async () => {
  for (const body of [{}, { resultCount: 0, results: [{}] },
    { resultCount: 1, results: [{ trackId: Number(id), bundleId: 'other.app', version: '1.1.0' }] },
    listing('invalid')]) {
    await assert.rejects(checkAppStoreUpdate('1.0.0', id, bundle, 'UA', lookup(body)));
  }
  await assert.rejects(checkAppStoreUpdate('1.0.0', id, bundle, 'UA', lookup({}, 503)));
  await assert.rejects(checkAppStoreUpdate('1.0.0', id, bundle, 'UA', async () => { throw new TypeError('offline'); }));
});

test('stalled network request is aborted', async () => {
  const stalled: typeof fetch = async (_input, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new Error('timeout')), { once: true });
  });
  await assert.rejects(checkAppStoreUpdate('1.0.0', id, bundle, null, stalled, 5), /timeout/);
});
