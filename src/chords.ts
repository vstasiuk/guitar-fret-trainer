export const chordTypes = [
  ['','0 4 7'], ['m','0 3 7'], ['5','0 7'], ['7','0 4 7 10'],
  ['maj7','0 4 7 11'], ['m7','0 3 7 10'], ['sus2','0 2 7'], ['sus4','0 5 7'],
  ['dim','0 3 6'], ['dim7','0 3 6 9'], ['aug','0 4 8'], ['6','0 4 7 9'],
  ['m6','0 3 7 9'], ['add9','0 2 4 7'], ['9','0 2 4 7 10'],
  ['maj9','0 2 4 7 11'], ['m9','0 2 3 7 10'], ['m7b5','0 3 6 10'],
] as const;
export const roots = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const flats = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
export const tuning = [40,45,50,55,59,64];
export type Shape = { frets: number[]; fingers: number[]; barre?: { fret:number; from:number; to:number }; score:number };
export type Chord = { id:string; root:number; suffix:string; notes:number[]; shapes:Shape[] };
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
export function chordName(chord:Chord, flat=false) {return (flat?flats:roots)[chord.root]+chord.suffix;}
export function searchChords(query:string) {
  const q=query.trim().replace(/♯/g,'#').replace(/♭/g,'b').replace(/\s/g,'').toLowerCase();
  const matches=(c:Chord)=>[c.id,chordName(c,true)].map(x=>x.toLowerCase());
  return getCatalog().filter(c=>matches(c).some(x=>x.startsWith(q))).sort((a,b)=>Number(matches(b).includes(q))-Number(matches(a).includes(q)));
}

// Label the theoretical chord degrees, rather than arbitrary pitch-class enharmonics.
export function chordNotes(chord:Chord,flat=false):string[] {
  const letters=['C','D','E','F','G','A','B'];
  const natural=[0,2,4,5,7,9,11];
  const rootLetter=letters.indexOf((flat?flats:roots)[chord.root][0]);
  return chord.notes.map(note=>{
    const interval=(note-chord.root+12)%12;
    const degree=interval===0?0:interval===2?1:interval===3||interval===4?2:
      interval===5?3:interval===6||interval===7||interval===8?4:
      interval===9&&chord.suffix!=='dim7'?5:6;
    const letter=(rootLetter+degree)%7;
    const accidental=(note-natural[letter]+18)%12-6;
    return letters[letter]+(accidental<0?'♭'.repeat(-accidental):'♯'.repeat(accidental));
  });
}
