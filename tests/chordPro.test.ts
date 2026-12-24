import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseChordPro, songChordFingerings, transposeSongChord, transposeSongChordFret } from '../src/chordPro.ts';
import { bundledSongs } from '../src/bundledSongs.ts';

test('keeps ChordPro chords attached to a syllable, an adjacent chord, or a chord-only line', () => {
  const song = parseChordPro('\uFEFF{title: Test}\r\n{artist: Artist}\r\n{key: Dm}\r\n{sov: Verse 1}\r\n[Dm]По[G]чни [A][C]грати\r\n[G] [Am]\r\n{eov}\r\n', 'test.cho');
  assert.equal(song.title, 'Test');
  assert.equal(song.artist, 'Artist');
  assert.equal(song.key, 'Dm');
  assert.deepEqual(song.sections, [{ kind: 'verse', label: 'Verse 1', lines: [
    [[{ text: 'По', chord: 'Dm' }, { text: 'чни', chord: 'G' }], [{ text: '', chord: 'A' }], [{ text: 'грати', chord: 'C' }]],
    [[{ text: '', chord: 'G' }], [{ text: '', chord: 'Am' }]],
  ] }]);
});

test('reuses a written chorus and rejects files without recognizable chords', () => {
  const song = parseChordPro('{soc}\n[C]Test\n{eoc}\n{sov}\n[G]Line\n{eov}\n{chorus: Reprise}', 'Example.chordpro');
  assert.equal(song.title, 'Example');
  assert.equal(song.sections[2].label, 'Reprise');
  assert.deepEqual(song.sections[0].lines, song.sections[2].lines);
  assert.throws(() => parseChordPro('Only lyrics', 'lyrics.cho'));
});

test('transposes the root and slash bass while preserving the chord quality', () => {
  assert.equal(transposeSongChord('B♭maj7/D', -2), 'Abmaj7/C');
  assert.equal(transposeSongChord('F#m7/C#', 1), 'Gm7/D');
  assert.equal(transposeSongChord('B♭maj7', 0), 'B♭maj7');
  assert.equal(transposeSongChord('C', 1, true), 'Db');
  assert.equal(transposeSongChord('N.C.', 4), 'N.C.');
});

test('song and section strum links resolve known exercises and carry over to a repeated chorus', () => {
  const song = parseChordPro(
    '{strum: strum-six}\n{sov}\n{strum: missing}\n[C]Verse\n{eov}\n'
      + '{soc}\n{strum: STRUM-EIGHT}\n[G]Chorus\n{eoc}\n{chorus}',
    'test.cho',
  );
  assert.equal(song.strum, 'strum-six');
  assert.equal(song.sections[0].strum, undefined);
  assert.equal(song.sections[1].strum, 'strum-eight');
  assert.equal(song.sections[2].strum, 'strum-eight');
});

test('reads per-chord fret tags and legacy position notes without affecting the next section', () => {
  const song = parseChordPro(
    '{start_of_intro}\n[Am@5] [Dm] [Em@99]\nDm (V лад)\n{end_of_intro}\n{sov}\n[Dm]Line\n{eov}',
    'test.cho',
  );
  assert.deepEqual(song.sections[0].lines.flat(2).map(({ chord, fret }) => [chord, fret]),
    [['Am', 5], ['Dm', 5], ['Em', undefined]]);
  assert.equal(song.sections[1].lines[0][0][0].fret, undefined);
  assert.equal(transposeSongChordFret(5, 2), 7);
  assert.equal(transposeSongChordFret(5, -5), undefined);
});

test('opens the requested intro fingerings for Kvitka and keeps the other variants available', () => {
  const song = bundledSongs.find(item => item.id === 'okean-elzy-kvitka')!;
  const intro = song.sections[0].lines.flat(2);
  assert.deepEqual(intro.map(({ chord, fret }) => [chord, fret]),
    [['Am', 5], ['Em', 7], ['Dm', 5], ['Em', 7]]);
  for (const { chord, fret } of intro) {
    const standard = songChordFingerings(chord!);
    const atPosition = songChordFingerings(chord!, fret);
    assert.equal(atPosition.matchedFret, fret);
    assert.equal(Math.min(...atPosition.shapes[0].frets.filter(value => value > 0)), fret);
    assert.equal(atPosition.shapes.length, standard.shapes.length);
    assert.ok(standard.shapes.every(shape => atPosition.shapes.includes(shape)));
  }
  assert.equal(songChordFingerings('Am', 24).matchedFret, undefined);
});
