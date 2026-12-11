import {useEffect,useState} from 'react';
import {Pressable,Text,TextInput,View,StyleSheet} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {requireOptionalNativeModule} from 'expo';
import {catalog,chordName,chordTypes,pitches,popular,roots,searchChords} from './chords';
import type {Shape} from './chords';
import {ChordDiagram} from './ChordDiagram';
import {chordTranslations} from './chordTranslations';
import {noteLabel} from './music';
import type {Settings} from './music';
import {palette,radius,space,type} from './design';
const audio=requireOptionalNativeModule<{playChord?:(pitches:number[],arpeggio:boolean)=>Promise<void>;stop:()=>Promise<void>}>('GuitarAudio');
const key='chords.history.v1';
type History={favorites:string[];recent:string[]};
type Filter='any'|'easy'|'open'|'barre'|'noBarre';
const valid=(v:unknown):string[]=>Array.isArray(v)?[...new Set(v.filter((id):id is string=>typeof id==='string'&&catalog.some(c=>c.id===id)))]:[];
function Chip({label,selected,onPress}:{label:string;selected?:boolean;onPress:()=>void}) {
 return <Pressable accessibilityRole="button" accessibilityState={{selected:!!selected}} onPress={onPress} style={[styles.chip,selected&&styles.selected]}><Text style={[styles.chipText,selected&&styles.selectedText]}>{label}</Text></Pressable>;
}
export function ChordsScreen({settings}:{settings:Settings}) {
 const t=chordTranslations[settings.language],flat=settings.notation==='flat';
 const [query,setQuery]=useState(''),[id,setId]=useState('Am'),[index,setIndex]=useState(0),[filter,setFilter]=useState<Filter>('any');
 const [expanded,setExpanded]=useState(true),[history,setHistory]=useState<History>({favorites:[],recent:[]}),[ready,setReady]=useState(false),[error,setError]=useState(false),[audioError,setAudioError]=useState(false);
 useEffect(()=>{let active=true;void AsyncStorage.getItem(key).then(raw=>{if(active&&raw){const data=JSON.parse(raw);setHistory({favorites:valid(data?.favorites),recent:valid(data?.recent).slice(0,18)});}}).catch(()=>{if(active)setError(true);}).finally(()=>{if(active)setReady(true);});return()=>{active=false;void audio?.stop().catch(()=>{});};},[]);
 useEffect(()=>{if(ready)void AsyncStorage.setItem(key,JSON.stringify(history)).catch(()=>setError(true));},[history,ready]);
 const chord=catalog.find(c=>c.id===id)!;
 const favorite=history.favorites.includes(id);
 const name=(id:string)=>chordName(catalog.find(c=>c.id===id)!,flat).replace('#','♯').replace(/b/g,'♭');
 function choose(next:string){setId(next);setIndex(0);setFilter('any');setQuery('');setAudioError(false);void audio?.stop().catch(()=>{});if(ready)setHistory(h=>({...h,recent:[next,...h.recent.filter(x=>x!==next)].slice(0,18)}));}
 function toggle(){if(ready)setHistory(h=>({...h,favorites:favorite?h.favorites.filter(x=>x!==id):[id,...h.favorites]}));}
 const easy=(s:Shape)=>!s.barre&&Math.max(...s.frets)<=4&&Math.max(...s.fingers)<=3;
 const shapes=chord.shapes.filter(s=>filter==='any'||(filter==='easy'?easy(s):filter==='open'?s.frets.includes(0):filter==='barre'?!!s.barre:!s.barre));
 const shape=shapes[index];
 function play(arpeggio:boolean){if(!shape||!audio?.playChord)return;setAudioError(false);void audio.playChord(pitches(shape),arpeggio).catch(()=>setAudioError(true));}
 const group=(ids:string[])=><View style={styles.group}>{ids.map(c=><Chip key={c} label={name(c)} selected={id===c} onPress={()=>choose(c)}/>)}</View>;
 return <View style={styles.screen}>
   <TextInput accessibilityLabel={t.search} placeholder={t.search} placeholderTextColor={palette.secondary} value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} style={styles.input} />
   {query.trim()?<View style={styles.group}>{searchChords(query).length?searchChords(query).map(c=><Chip key={c.id} label={name(c.id)} onPress={()=>choose(c.id)}/>):<Text style={styles.secondary}>{t.empty}</Text>}</View>:<>
     <View style={styles.card}>
       <Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(v=>!v)} style={styles.headingRow}><Text style={styles.heading}>{t.popular}</Text><Text style={styles.heading}>{expanded?'⌃':'⌄'}</Text></Pressable>
       {expanded&&group(popular)}
     </View>
     {history.favorites.length>0&&<View style={styles.card}><Text style={styles.heading}>{t.favorites}</Text>{group(history.favorites)}</View>}
     {history.recent.length>0&&<View style={styles.card}><Text style={styles.heading}>{t.recent}</Text>{group(history.recent)}</View>}
     <Text style={styles.heading}>{t.all}</Text>
     <Text style={styles.secondary}>{t.root}</Text>
     <View style={styles.group}>{roots.map((r,i)=><Chip key={r} label={noteLabel(i,flat?'flat':'sharp')} selected={i===chord.root} onPress={()=>choose(r+chord.suffix)}/>)}</View>
     <Text style={styles.secondary}>{t.quality}</Text>
     <View style={styles.group}>{chordTypes.map(([suffix])=><Chip key={suffix} label={suffix===''?t.major:suffix==='m'?t.minor:suffix.replace('b','♭')} selected={suffix===chord.suffix} onPress={()=>choose(roots[chord.root]+suffix)}/>)}</View>
     <View style={styles.card}>
       <View style={styles.headingRow}><Text style={styles.title}>{name(id)}</Text><Pressable accessibilityRole="button" accessibilityLabel={favorite?t.remove:t.add} accessibilityState={{selected:favorite,disabled:!ready}} disabled={!ready} onPress={toggle} style={styles.chip}><Text style={styles.heading}>{favorite?'♥':'♡'}</Text></Pressable></View>
       <Text style={styles.secondary}>{t.notes}: {chord.notes.map(n=>noteLabel(n,flat?'flat':'sharp')).join(' – ')}</Text>
       <View style={styles.group}>{(['any','easy','open','noBarre','barre'] as const).map(f=><Chip key={f} label={t[f]} selected={filter===f} onPress={()=>{setFilter(f);setIndex(0);void audio?.stop().catch(()=>{});}}/>)}</View>
       {shape?<><ChordDiagram shape={shape} fretLabel={t.fret}/>
         <Text style={[styles.secondary,{textAlign:'center'}]}>{[easy(shape)?t.easy:'',shape.frets.includes(0)?t.open:'',shape.barre?t.barre:t.noBarre].filter(Boolean).join(' · ')}</Text>
         <View style={styles.headingRow}><Pressable disabled={index===0} accessibilityRole="button" accessibilityLabel={t.previous} accessibilityState={{disabled:index===0}} onPress={()=>{setIndex(i=>i-1);void audio?.stop().catch(()=>{});}} style={[styles.chip,index===0&&styles.disabled]}><Text style={styles.heading}>‹</Text></Pressable><Text style={styles.secondary}>{t.shapes} {index+1} / {shapes.length}</Text><Pressable disabled={index===shapes.length-1} accessibilityRole="button" accessibilityLabel={t.next} accessibilityState={{disabled:index===shapes.length-1}} onPress={()=>{setIndex(i=>i+1);void audio?.stop().catch(()=>{});}} style={[styles.chip,index===shapes.length-1&&styles.disabled]}><Text style={styles.heading}>›</Text></Pressable></View>
         {audio?.playChord?<View style={styles.group}><Chip label={'♪ '+t.play} onPress={()=>play(false)}/><Chip label={t.arpeggio} onPress={()=>play(true)}/></View>:<Text style={styles.secondary}>{t.unavailable}</Text>}
         {audioError&&<Text style={styles.secondary}>{t.unavailable}</Text>}
       </>:<Text style={styles.secondary}>{t.noShapes}</Text>}
     </View>
   </>}
   {error&&<Text style={styles.secondary}>{t.storage}</Text>}
 </View>;
}
const styles=StyleSheet.create({
 screen:{gap:space.md},card:{backgroundColor:palette.surface,borderRadius:radius.lg,padding:space.md,gap:space.md,borderWidth:StyleSheet.hairlineWidth,borderColor:palette.border},
 input:{backgroundColor:palette.surface,borderRadius:radius.md,borderColor:palette.border,borderWidth:1,minHeight:48,paddingHorizontal:space.md,color:palette.ink,fontSize:17},
 headingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:44,gap:space.sm},heading:{...type.heading,color:palette.ink,flexShrink:1},title:{...type.title,color:palette.ink},secondary:{...type.caption,color:palette.secondary},
 group:{flexDirection:'row',flexWrap:'wrap',gap:space.sm},chip:{minHeight:44,minWidth:44,paddingHorizontal:space.md,paddingVertical:space.sm,borderRadius:radius.sm,backgroundColor:palette.tint,justifyContent:'center',alignItems:'center'},selected:{backgroundColor:palette.accent},chipText:{...type.body,color:palette.ink},selectedText:{color:palette.onAccent},disabled:{opacity:.35},
});
