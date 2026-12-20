import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { appShareMessage, appShareText } from '../src/appShare.ts';
import type { Language } from '../src/music.ts';

const { expo } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
const links = { appStore: expo.ios.appStoreUrl, playStore: expo.android.playStoreUrl };

test('share and copy payloads include the complete localized invitation and only the platform’s store link', () => {
  for (const language of Object.keys(appShareText) as Language[]) {
    for (const platform of ['ios', 'android'] as const) {
      const text = appShareMessage(language, platform, links);
      assert.deepEqual(text.split('\n\n'), [
        appShareText[language].message,
        platform === 'ios' ? links.appStore : links.playStore,
        appShareText[language].hashtags,
      ]);
      assert.match(text, /Guitar Note Quest/);
      assert.doesNotMatch(text, platform === 'ios' ? /play\.google\.com/ : /apps\.apple\.com/);
    }
  }
});
