import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog,pitches,popular,searchChords} from '../src/chords.ts';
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
