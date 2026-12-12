import {useEffect,useRef,useState} from 'react';
import {AppState,Keyboard,Pressable,Text,TextInput,View,StyleSheet,useWindowDimensions} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {requireOptionalNativeModule} from 'expo';
import {getCatalog,chordNotes,chordName,chordTypes,pitches,popular,roots,searchChords} from './chords';
import type {Shape} from './chords';
import {ChordDiagram} from './ChordDiagram';
import {chordTranslations} from './chordTranslations';
import {noteLabel} from './music';
import type {Settings} from './music';
import { radius,space,type } from './design';
import { themedStyles, useTheme } from './theme';
import { SettingsChevron, SettingsDivider, useSettingsStyles } from './settingsUI';
import { popularChordLayout } from './practiceSettingsLayout';
const audio=requireOptionalNativeModule<{playChord?:(pitches:number[],arpeggio:boolean)=>Promise<void>;stop:()=>Promise<void>}>('GuitarAudio');
const key='chords.history.v1';
type History={favorites:string[];recent:string[];popularExpanded?:boolean};
type Filter='any'|'easy'|'open'|'barre'|'noBarre';
const valid=(v:unknown):string[]=>Array.isArray(v)?[...new Set(v.filter((id):id is string=>typeof id==='string'&&getCatalog().some(c=>c.id===id)))]:[];
function Chip({label,selected,onPress,width}:{label:string;selected?:boolean;onPress:()=>void;width?:number}) {
 const styles = useStyles();
 return <Pressable accessibilityRole="button" accessibilityState={{selected:!!selected}} onPress={onPress} style={[styles.chip,width !== undefined && [styles.gridChip, {width}],selected&&styles.selected]}><Text style={[styles.chipText,selected&&styles.selectedText]}>{label}</Text></Pressable>;
}
export function ChordsScreen({settings,showDetails}:{settings:Settings;showDetails:(offset:number)=>void}) {
 const styles = useStyles();
 const ui = useSettingsStyles();
 const { mode, palette } = useTheme();
 const t=chordTranslations[settings.language],flat=settings.notation==='flat';
 const [query,setQuery]=useState(''),[id,setId]=useState('Am'),[index,setIndex]=useState(0),[filter,setFilter]=useState<Filter>('any');
 const [popularWidth, setPopularWidth] = useState(0);
 const { fontScale } = useWindowDimensions();
 const popularLayout = popularChordLayout(popularWidth, fontScale, popular.length, space.sm);
 let rowOffset = 0;
 const [filtersExpanded, setFiltersExpanded] = useState(false);
 const [history,setHistory]=useState<History>({favorites:[],recent:[]}),[ready,setReady]=useState(false),[error,setError]=useState(false),[audioError,setAudioError]=useState(false);
 useEffect(()=>{let active=true;void AsyncStorage.getItem(key).then(raw=>{if(active&&raw){const data=JSON.parse(raw);setHistory({favorites:valid(data?.favorites),recent:valid(data?.recent).slice(0,18),popularExpanded:data?.popularExpanded!==false});}}).catch(()=>{if(active)setError(true);}).finally(()=>{if(active)setReady(true);});return()=>{active=false;void audio?.stop().catch(()=>{});};},[]);
 useEffect(()=>{if(ready)void AsyncStorage.setItem(key,JSON.stringify(history)).catch(()=>setError(true));},[history,ready]);
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active')void audio?.stop().catch(()=>{});});return()=>sub.remove();},[]);
 const anchor=useRef({screen:0,card:0,pending:false});
 const catalog=getCatalog();
 const chord=catalog.find(c=>c.id===id)!;
 const favorite=history.favorites.includes(id),expanded=history.popularExpanded!==false;
 const name=(id:string)=>chordName(catalog.find(c=>c.id===id)!,flat).replace('#','♯').replace(/b/g,'♭');
 function choose(next: string, { jump = true, collapsePopular = false } = {}) {
   Keyboard.dismiss();
   setId(next);
   setIndex(0);
   setFilter('any');
   setFiltersExpanded(false);
   setQuery('');
   setAudioError(false);
   void audio?.stop().catch(()=>{});
   if (ready) {
     setHistory(h => ({
       ...h,
       recent: [next, ...h.recent.filter(item => item !== next)].slice(0, 18),
       popularExpanded: collapsePopular ? false : h.popularExpanded,
     }));
   }
   if (jump) {
     if (query.trim() || collapsePopular) anchor.current.pending = true;
     else showDetails(anchor.current.screen + anchor.current.card);
   }
 }
 function toggle(){if(ready)setHistory(h=>({...h,favorites:favorite?h.favorites.filter(x=>x!==id):[id,...h.favorites]}));}
 const easy=(s:Shape)=>!s.barre&&Math.max(...s.frets)<=4&&Math.max(...s.fingers)<=3;
 const shapes=chord.shapes.filter(s=>filter==='any'||(filter==='easy'?easy(s):filter==='open'?s.frets.includes(0):filter==='barre'?!!s.barre:!s.barre));
 const shape=shapes[index];
 function play(arpeggio:boolean){if(!shape||!audio?.playChord)return;setAudioError(false);void audio.playChord(pitches(shape),arpeggio).catch(()=>setAudioError(true));}
 const results=query.trim()?searchChords(query):[];
 const group = (ids: string[], onChoose: (id: string) => void = choose) => (
   <View style={styles.group}>{ids.map(c => <Chip key={c} label={name(c)} selected={id===c} onPress={() => onChoose(c)} />)}</View>
 );
 return <View style={styles.screen} onLayout={e=>{anchor.current.screen=e.nativeEvent.layout.y;}}>
   <TextInput accessibilityLabel={t.search} placeholder={t.search} placeholderTextColor={palette.secondary} keyboardAppearance={mode} value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} style={styles.input} />
   {query.trim()?<View style={styles.group}>{results.length?results.map(c=><Chip key={c.id} label={name(c.id)} onPress={()=>choose(c.id)}/>):<Text style={styles.secondary}>{t.empty}</Text>}</View>:<>
     <View style={ui.card}>
       <Pressable accessibilityRole="button" accessibilityState={{ expanded, disabled: !ready }} disabled={!ready}
         onPress={() => setHistory(h => ({ ...h, popularExpanded: h.popularExpanded === false }))} style={ui.row}>
         <Text style={ui.label}>{t.popular}</Text>
         <SettingsChevron expanded={expanded} />
       </Pressable>
       {ready && expanded && <>
         <SettingsDivider />
         <View style={styles.popularGrid} onLayout={({ nativeEvent }) => setPopularWidth(nativeEvent.layout.width)}>
           {popularWidth > 0 && popularLayout.rows.map(count => {
             const offset = rowOffset;
             rowOffset += count;
             return <View key={offset} style={styles.popularRow}>
               {popular.slice(offset, offset + count).map(next =>
                 <Chip key={next} label={name(next)} selected={id === next} width={popularLayout.cellWidth}
                   onPress={() => choose(next, { collapsePopular: true })} />)}
             </View>;
           })}
         </View>
       </>}
     </View>
     <View style={styles.card} onLayout={e=>{anchor.current.card=e.nativeEvent.layout.y;if(anchor.current.pending){anchor.current.pending=false;showDetails(anchor.current.screen+anchor.current.card);}}}>
       <View style={styles.headingRow}><Text style={styles.title}>{name(id)}</Text><Pressable accessibilityRole="button" accessibilityLabel={favorite?t.remove:t.add} accessibilityState={{selected:favorite,disabled:!ready}} disabled={!ready} onPress={toggle} style={styles.chip}><Text style={styles.heading}>{favorite?'♥':'♡'}</Text></Pressable></View>
       <Text style={styles.secondary}>{t.notes}: {chordNotes(chord,flat).join(' – ')}</Text>
       <View style={ui.card}>
         <Pressable accessibilityRole="button" accessibilityLabel={t.filters + ', ' + t[filter]}
           accessibilityState={{ expanded: filtersExpanded }} onPress={() => setFiltersExpanded(value => !value)} style={ui.row}>
           <Text style={ui.label}>{t.filters}</Text>
           <Text style={styles.filterValue}>{t[filter]}</Text>
           <SettingsChevron expanded={filtersExpanded} />
         </Pressable>
         {filtersExpanded && <>
           <SettingsDivider />
           <View style={styles.group}>
             {(['any', 'easy', 'open', 'noBarre', 'barre'] as const).map(option => (
               <Chip key={option} label={t[option]} selected={filter === option} onPress={() => {
                 setFilter(option);
                 setIndex(0);
                 void audio?.stop().catch(() => {});
               }} />
             ))}
           </View>
         </>}
       </View>
       {shape?<><ChordDiagram shape={shape} fretLabel={t.fret}/>
         {audio?.playChord?<View style={styles.group}><Chip label={'♪ '+t.play} onPress={()=>play(false)}/><Chip label={t.arpeggio} onPress={()=>play(true)}/></View>:<Text style={styles.secondary}>{t.unavailable}</Text>}
         {audioError&&<Text style={styles.secondary}>{t.unavailable}</Text>}
         <Text style={[styles.secondary,{textAlign:'center'}]}>{[easy(shape)?t.easy:'',shape.frets.includes(0)?t.open:'',shape.barre?t.barre:t.noBarre].filter(Boolean).join(' · ')}</Text>
         <View style={styles.headingRow}><Pressable disabled={index===0} accessibilityRole="button" accessibilityLabel={t.previous} accessibilityState={{disabled:index===0}} onPress={()=>{setIndex(i=>i-1);void audio?.stop().catch(()=>{});}} style={[styles.chip,index===0&&styles.disabled]}><Text style={styles.heading}>‹</Text></Pressable><Text style={styles.secondary}>{t.shapes} {index+1} / {shapes.length}</Text><Pressable disabled={index===shapes.length-1} accessibilityRole="button" accessibilityLabel={t.next} accessibilityState={{disabled:index===shapes.length-1}} onPress={()=>{setIndex(i=>i+1);void audio?.stop().catch(()=>{});}} style={[styles.chip,index===shapes.length-1&&styles.disabled]}><Text style={styles.heading}>›</Text></Pressable></View>
       </>:<Text style={styles.secondary}>{t.noShapes}</Text>}
     </View>
     {history.favorites.length>0&&<View style={styles.card}><Text style={styles.heading}>{t.favorites}</Text>{group(history.favorites)}</View>}
     {history.recent.length>0&&<View style={styles.card}><Text style={styles.heading}>{t.recent}</Text>{group(history.recent)}</View>}
     <Text style={styles.heading}>{t.all}</Text>
     <Text style={styles.secondary}>{t.root}</Text>
     <View style={styles.group}>{roots.map((r,i)=><Chip key={r} label={noteLabel(i,flat?'flat':'sharp')} selected={i===chord.root} onPress={()=>choose(r+chord.suffix,{jump:false})}/>)}</View>
     <Text style={styles.secondary}>{t.quality}</Text>
     <View style={styles.group}>{chordTypes.map(([suffix])=><Chip key={suffix} label={suffix===''?t.major:suffix==='m'?t.minor:suffix.replace('b','♭')} selected={suffix===chord.suffix} onPress={()=>choose(roots[chord.root]+suffix)}/>)}</View>

   </>}
   {error&&<Text style={styles.secondary}>{t.storage}</Text>}
 </View>;
}
const useStyles = themedStyles(palette => StyleSheet.create({
 screen:{gap:space.md},card:{backgroundColor:palette.surface,borderRadius:radius.lg,padding:space.md,gap:space.md,borderWidth:StyleSheet.hairlineWidth,borderColor:palette.border},
 input:{backgroundColor:palette.surface,borderRadius:radius.md,borderColor:palette.border,borderWidth:1,minHeight:48,paddingHorizontal:space.md,color:palette.ink,fontSize:17},
 filterValue:{...type.caption,color:palette.secondary,flexShrink:1,textAlign:'right'},
 headingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:44,gap:space.sm},heading:{...type.heading,color:palette.ink,flexShrink:1},title:{...type.title,color:palette.ink},secondary:{...type.caption,color:palette.secondary},
 gridChip:{paddingHorizontal:space.xs},popularGrid:{gap:space.sm},popularRow:{flexDirection:'row',justifyContent:'center',gap:space.sm},
 group:{flexDirection:'row',flexWrap:'wrap',gap:space.sm},chip:{minHeight:44,minWidth:44,paddingHorizontal:space.md,paddingVertical:space.sm,borderRadius:radius.sm,backgroundColor:palette.tint,justifyContent:'center',alignItems:'center'},selected:{backgroundColor:palette.accent},chipText:{...type.body,color:palette.ink},selectedText:{color:palette.onAccent},disabled:{opacity:.35},
}));
