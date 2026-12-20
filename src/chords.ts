import { degreeSemitones, noteAtDegree, pitchClass } from './intervals.ts';

export const chordFormulas = [
  ['', ['1', '3', '5']], ['m', ['1', '♭3', '5']], ['5', ['1', '5']],
  ['7', ['1', '3', '5', '♭7']], ['maj7', ['1', '3', '5', '7']], ['m7', ['1', '♭3', '5', '♭7']],
  ['sus2', ['1', '2', '5']], ['sus4', ['1', '4', '5']],
  ['dim', ['1', '♭3', '♭5']], ['dim7', ['1', '♭3', '♭5', '♭♭7']], ['aug', ['1', '3', '♯5']],
  ['6', ['1', '3', '5', '6']], ['m6', ['1', '♭3', '5', '6']], ['add9', ['1', '3', '5', '9']],
  ['9', ['1', '3', '5', '♭7', '9']], ['maj9', ['1', '3', '5', '7', '9']], ['m9', ['1', '♭3', '5', '♭7', '9']],
  ['m7b5', ['1', '♭3', '♭5', '♭7']],
] as const;

export type ChordSuffix = typeof chordFormulas[number][0];
export const chordTypes = chordFormulas.map(([suffix, degrees]) => [
  suffix, degrees.map(degree => pitchClass(degreeSemitones(degree))).sort((a, b) => a - b).join(' '),
] as const);

export function chordDegrees(suffix: ChordSuffix): readonly string[] {
  return chordFormulas.find(([type]) => type === suffix)![1];
}

export function chordDegreeColor(degree: string) {
  switch (degree.replace(/[♭♯]/g, '')) {
    case '1': return '#A52D43';
    case '3': return '#9A4213';
    case '5': return '#2F6B35';
    case '7': return '#2E55A3';
    default: return '#713E96';
  }
}

export function chordPitchClasses(root: number, suffix: ChordSuffix) {
  return chordDegrees(suffix).map(degree => pitchClass(root + degreeSemitones(degree)));
}

export function matchingChords(notes: readonly number[]) {
  const selected = new Set(notes);
  if (selected.size < 2) return [];
  return roots.flatMap((_, root) => chordFormulas.flatMap(([suffix, degrees]) =>
    selected.size === degrees.length && selected.has(root) &&
    chordPitchClasses(root, suffix).every(note => selected.has(note)) ? [{ root, suffix }] : []));
}

export const roots = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const flats = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
export const tuning = [40,45,50,55,59,64];
export type Shape = { frets: number[]; fingers: number[]; barre?: { fret:number; from:number; to:number }; score:number };
export type Chord = { id:string; root:number; suffix:ChordSuffix; notes:number[]; shapes:Shape[] };
export const popular = ['Am','Dm','E','Em','C','F','G','D','A','Bm','B','E7','A7','D7','G7','C7','B7','F#m'];
const open: Record<string, number[]> = {
  C:[-1,3,2,0,1,0], Am:[-1,0,2,2,1,0], Dm:[-1,-1,0,2,3,1],
  E:[0,2,2,1,0,0], Em:[0,2,2,0,0,0], G:[3,2,0,0,0,3],
  D:[-1,-1,0,2,3,2], A:[-1,0,2,2,2,0], F:[-1,-1,3,2,1,1],
  E7:[0,2,0,1,0,0], A7:[-1,0,2,0,2,0], D7:[-1,-1,0,2,1,2],
  G7:[3,2,0,0,0,1], C7:[-1,3,2,3,1,0], B7:[-1,2,1,2,0,2],
  B:[-1,2,4,4,4,2], Bm:[-1,2,4,4,3,2], 'F#m':[2,4,4,2,2,2],
};
export const chordDiagramFretCount = 4;

export function chordDiagramStart(frets: readonly number[]) {
  const pressed = frets.filter(fret => fret > 0);
  return Math.max(...pressed) <= chordDiagramFretCount ? 1 : Math.min(...pressed);
}

export function pitches(shape:Shape) { return shape.frets.flatMap((f,i)=>f<0?[]:[tuning[i]+f]); }
export function chordShapeDegrees(chord: Pick<Chord, 'root' | 'suffix'>, shape: Shape) {
  const formula = chordDegrees(chord.suffix);
  return shape.frets.map((fret, string) => fret < 0 ? undefined : formula.find(degree =>
    pitchClass(chord.root + degreeSemitones(degree)) === pitchClass(tuning[string] + fret)));
}

function fingering(frets:number[]): Shape | undefined {
  const pressed = frets.filter(f=>f>0);
  const min = Math.min(...pressed), max = Math.max(...pressed);
  if (pressed.length && max-min>3) return;
  const fingers = frets.map(()=>0);
  const atMin = frets.flatMap((f,i)=>f===min?[i]:[]);
  const from=atMin[0], to=atMin[atMin.length-1];
  // A barre may pass under higher fretted strings, never an open or muted string.
  const barre = pressed.length>=4 && atMin.length>=2 && frets.slice(from,to+1).every(f=>f>=min)
    ? {fret:min,from,to}:undefined;
  let finger=0;
  if(barre) { finger++; atMin.forEach(i=>fingers[i]=finger); }
  for(const f of [...new Set(pressed)].sort((a,b)=>a-b)) {
    for(let i=0;i<6;i++) if(frets[i]===f&&!fingers[i]) fingers[i]=++finger;
  }
  if(finger>4) return;
  return {frets:[...frets],fingers,barre,score:(pressed.length?min:0)*2+finger*2+(barre?8:0)+frets.filter(f=>f<0).length*3+(pressed.length?max-min:0)*2};
}
function shapesFor(id:string,root:number,notes:number[]):Shape[] {
  const result:Shape[]=[]; const seen=new Set<string>();
  function add(frets:number[], preferred=false) {
    const ps=frets.flatMap((f,i)=>f<0?[]:[tuning[i]+f]);
    if(!ps.length || ps[0]%12!==root || notes.some(n=>!ps.some(p=>p%12===n)) || ps.some(p=>!notes.includes(p%12))) return;
    const key=frets.join(','); if(seen.has(key)) return;
    const shape=fingering(frets); if(!shape) return;
    seen.add(key); if(preferred) shape.score=-100; result.push(shape);
  }
  if(open[id]) add(open[id],true);
  // Bounded four-fret windows, contiguous sounding strings, root in bass,
  // all chord tones present and at most four independently assigned fingers.
  for(let start=1;start<=12;start++) {
    const choices=tuning.map(p=>[-1,...(start===1?[0]:[]),start,start+1,start+2,start+3].filter(f=>f<0||notes.includes((p+f)%12)));
    function visit(fs:number[]) {
      if(fs.length===6) {
        const first=fs.findIndex(f=>f>=0), last=fs.findLastIndex(f=>f>=0);
        if(first<0||fs.slice(first,last+1).includes(-1)) return;
        add(fs); return;
      }
      for(const f of choices[fs.length]) visit([...fs,f]);
    }
    visit([]);
  }
  const sorted=result.sort((a,b)=>a.score-b.score);
  // Prefer variety across neck positions instead of near-identical shapes.
  const chosen:Shape[]=[];
  const buckets=new Set<number>();
  for(const s of sorted) {
    const min=Math.min(...s.frets.filter(f=>f>0));
    if(!buckets.has(min)) {chosen.push(s);buckets.add(min);}
    if(chosen.length===6) break;
  }
  return [...chosen,...sorted.filter(s=>!chosen.includes(s))].slice(0,6);
}
let cachedCatalog:Chord[]|undefined;
export function getCatalog():Chord[] {
 return cachedCatalog ??= roots.flatMap((name,root)=>chordTypes.map(([suffix,formula])=>{
  const id=name+suffix,notes=formula.split(' ').map(n=>(root+Number(n))%12);
  return {id,root,suffix,notes,shapes:shapesFor(id,root,notes)};
}));
}
export function chordName(chord:Pick<Chord, 'root' | 'suffix'>, flat=false) {return (flat?flats:roots)[chord.root]+chord.suffix;}
export function searchChords(query:string) {
  const q=query.trim().replace(/♯/g,'#').replace(/♭/g,'b').replace(/\s/g,'').toLowerCase();
  const matches=(c:Chord)=>[c.id,chordName(c,true)].map(x=>x.toLowerCase());
  return getCatalog().filter(c=>matches(c).some(x=>x.startsWith(q))).sort((a,b)=>Number(matches(b).includes(q))-Number(matches(a).includes(q)));
}

export function chordNotes(chord: Pick<Chord, 'root' | 'suffix'>, flat = false): string[] {
  const root = (flat ? flats : roots)[chord.root].replace('#', '♯').replace('b', '♭');
  return chordDegrees(chord.suffix).map(degree => noteAtDegree(root, degree));
}
