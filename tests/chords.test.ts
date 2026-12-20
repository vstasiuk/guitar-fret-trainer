import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getCatalog,chordDegrees,matchingChords,chordDiagramFretCount,chordDiagramStart,chordNotes,pitches,popular,searchChords} from '../src/chords.ts';
const catalog=getCatalog();
test('all 216 chords have valid playable shapes',()=>{
  assert.equal(catalog.length,216);
  for(const c of catalog) {
    assert.ok(c.shapes.length,c.id);
    for(const s of c.shapes) {
      const ps=pitches(s);
      assert.equal(ps[0]%12,c.root,c.id);
      assert.deepEqual([...new Set(ps.map(p=>p%12))].sort((a,b)=>a-b),[...c.notes].sort((a,b)=>a-b),c.id);
      assert.ok(s.fingers.every(f=>f>=0&&f<=4));
    }
  }
  assert.ok(catalog.reduce((n,c)=>n+c.shapes.length,0)>=500);
});
test('enharmonic search, popular chords and open C',()=>{
  assert.equal(searchChords('B♭maj7')[0].id,'A#maj7');
  assert.equal(searchChords('F♯m')[0].id,'F#m');
  for(const id of popular) assert.equal(searchChords(id)[0].id,id);
  assert.deepEqual(searchChords('C')[0].shapes[0].frets,[-1,3,2,0,1,0]);
});

test('theoretical note spellings, safe audio range and barre geometry',()=>{
  assert.deepEqual(chordNotes(searchChords('Fm')[0]),['F','A♭','C']);
  assert.deepEqual(chordNotes(searchChords('Cdim7')[0]),['C','E♭','G♭','B♭♭']);
  assert.deepEqual(chordNotes(searchChords('Bbmaj7')[0],true),['B♭','D','F','A']);
  for(const chord of catalog) for(const shape of chord.shapes) {
    assert.ok(pitches(shape).every(p=>p>=36&&p<=83));
    assert.ok(shape.frets.every((f,i)=>f>0?shape.fingers[i]>0:shape.fingers[i]===0));
    if(shape.barre) {
      const {from,to,fret}=shape.barre;
      assert.ok(shape.frets.slice(from,to+1).every(f=>f>=fret));
      assert.equal(shape.fingers[from],1);
      assert.equal(shape.fingers[to],1);
    }
  }
});

test('chord diagrams start at fret 1 whenever the shape fits', () => {
  for (const id of ['A', 'G', 'B']) {
    assert.equal(chordDiagramStart(searchChords(id)[0].shapes[0].frets), 1, id);
  }
  assert.equal(chordDiagramStart([-1, 0, 0, 0, 0, 0]), 1);
  assert.equal(chordDiagramStart([-1, 2, 4, 4, 5, 2]), 2);
  for (const chord of catalog) for (const shape of chord.shapes) {
    const base = chordDiagramStart(shape.frets);
    assert.ok(shape.frets.every(fret => fret <= 0 || (fret >= base && fret < base + chordDiagramFretCount)), chord.id);
  }
});

test('formulas spell altered chord tones and identify all exact pitch-class matches', () => {
  assert.deepEqual(chordDegrees('add9'), ['1', '3', '5', '9']);
  assert.deepEqual(chordNotes(searchChords('Cadd9')[0]), ['C', 'E', 'G', 'D']);
  assert.deepEqual(chordNotes(searchChords('Caug')[0]), ['C', 'E', 'G♯']);
  assert.deepEqual(matchingChords([9, 0, 4, 9]), [{ root: 9, suffix: 'm' }]);
  assert.ok(matchingChords([0, 4, 7, 9]).some(({ root, suffix }) => root === 0 && suffix === '6'));
  assert.ok(matchingChords([0, 4, 7, 9]).some(({ root, suffix }) => root === 9 && suffix === 'm7'));
  assert.deepEqual(matchingChords([0, 1, 2]), []);
});
