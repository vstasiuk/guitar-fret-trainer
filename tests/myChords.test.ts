import assert from 'node:assert/strict';
import { test } from 'node:test';
import { myChordsSearchUrl, parseMyChordsBookmark } from '../src/myChords.ts';

test('opens the official MyChords search page in a supported locale', () => {
  assert.equal(myChordsSearchUrl('uk'), 'https://mychords.net/uk/search');
  assert.equal(myChordsSearchUrl('de'), 'https://mychords.net/de/search');
  assert.equal(myChordsSearchUrl('es'), 'https://mychords.net/en/search');
});

test('keeps only a MyChords page URL and the title used for the bookmark', () => {
  assert.deepEqual(parseMyChordsBookmark(' https://www.mychords.net/uk/artist/123-test-song.html?utm_source=share#chords ', '  My title  '),
    { url: 'https://mychords.net/uk/artist/123-test-song.html', title: 'My title' });
  assert.equal(parseMyChordsBookmark('https://mychords.net/en/artist/123-test-song.html', '')?.title, 'test song');
  for (const url of ['https://mychords.net/uk/search', 'http://mychords.net/uk/artist/123-test-song.html',
    'https://mychords.net.example.org/uk/artist', 'https://mychords.net@another.example/uk/artist',
    'https://other.example/mychords.net', 'javascript:alert(1)']) {
    assert.equal(parseMyChordsBookmark(url, ''), undefined);
  }
});
