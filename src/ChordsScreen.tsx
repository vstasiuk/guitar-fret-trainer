import {useEffect,useRef,useState} from 'react';
import type { ReactNode } from 'react';
import {AppState,Keyboard,Text,TextInput,View,StyleSheet,useWindowDimensions} from 'react-native';
import { MotionPressable } from './MotionPressable';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {requireOptionalNativeModule} from 'expo';
import {getCatalog,chordDegreeColor,chordDegrees,chordDiagramStart,chordShapeDegrees,chordNotes,chordName,chordTypes,pitches,popular,roots,searchChords} from './chords';
import type {Shape} from './chords';
import {ChordDiagram} from './ChordDiagram';
import {chordTranslations} from './chordTranslations';
import { favoriteChordId, favoriteFingering, favoriteKey, normalizeChordFavorites } from './chordFavorites';
import type { ChordFavorite } from './chordFavorites';
import {noteLabel, showNoteNames} from './music';
import type {Settings} from './music';
import { radius,space,type } from './design';
import { themedStyles, useTheme } from './theme';
import { useAnimateSection } from './sectionMotion';
import { SettingsChevron, SettingsDivider, useSettingsStyles } from './settingsUI';
import { chordChoiceLayout } from './practiceSettingsLayout';
import { harmonyText } from './harmonyTranslations';
import { seventhTypes } from './sevenths';
import { theoryLesson } from './theory';
import { progressKeys } from './progressStorageKeys';
import { queueProgressOperation, waitForProgressWrites } from './progressStorageQueue';
const audio=requireOptionalNativeModule<{playChord?:(pitches:number[],arpeggio:boolean)=>Promise<void>;stop:()=>Promise<void>}>('GuitarAudio');
const key = progressKeys.chords;
type History={favorites:ChordFavorite[];recent:string[];popularExpanded?:boolean};
type Filter='any'|'easy'|'open'|'barre'|'noBarre';
const valid=(v:unknown):string[]=>Array.isArray(v)?[...new Set(v.filter((id):id is string=>typeof id==='string'&&getCatalog().some(c=>c.id===id)))]:[];
function Chip({label,selected,onPress,width}:{label:string;selected?:boolean;onPress:()=>void;width?:number}) {
 const styles = useStyles();
 return <MotionPressable accessibilityRole="button" accessibilityState={{selected:!!selected}} onPress={onPress} style={[styles.chip,width !== undefined && [styles.gridChip, {width}],selected&&styles.selected]}><Text style={[styles.chipText,width !== undefined && styles.gridChipText,selected&&styles.selectedText]}>{label}</Text></MotionPressable>;
}
function ChordGrid({ options, selected, onSelect, kind = 'notes' }: {
  options: readonly { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
  kind?: 'notes' | 'types';
}) {
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const { rows, cellWidth } = chordChoiceLayout(width, fontScale, options.length, space.sm, kind);
  let offset = 0;
  return <View style={styles.grid} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
    {width > 0 && rows.map(count => {
      const start = offset;
      offset += count;
      return <View key={start} style={styles.gridRow}>
        {options.slice(start, offset).map(({ value, label }) =>
          <Chip key={value} label={label} selected={value === selected} width={cellWidth}
            onPress={() => onSelect(value)} />)}
      </View>;
    })}
  </View>;
}

function ChordSection({ title, expanded, onToggle, disabled = false, children }: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const ui = useSettingsStyles();
  const animateSection = useAnimateSection();
  return <View style={ui.card}>
    <MotionPressable accessibilityRole="button" accessibilityState={{ expanded, disabled }}
      disabled={disabled} onPress={() => {
        animateSection();
        onToggle();
      }} style={ui.row}>
      <Text style={ui.label}>{title}</Text>
      <SettingsChevron expanded={expanded} />
    </MotionPressable>
    {expanded && !disabled && <><SettingsDivider />{children}</>}
  </View>;
}

export function ChordsScreen({ settings, showDetails, initialChord, openChordTheory, openHarmony }: {
  settings: Settings; showDetails: (offset: number) => void; initialChord?: string; openChordTheory: (chord: string, topic: 'triads' | 'sevenths') => void; openHarmony: (chord: string) => void;
}) {
 const styles = useStyles();
 const ui = useSettingsStyles();
 const { mode, palette } = useTheme();
 const t=chordTranslations[settings.language],flat=settings.notation==='flat';
 const [query,setQuery]=useState(''),[id,setId]=useState(initialChord ?? 'Am'),[index,setIndex]=useState(0),[filter,setFilter]=useState<Filter>('any');
 const [filtersExpanded, setFiltersExpanded] = useState(false);
 const animateSection = useAnimateSection();
 const [favoritesExpanded, setFavoritesExpanded] = useState(false);
 const [recentExpanded, setRecentExpanded] = useState(false);
 const [history,setHistory]=useState<History>({favorites:[],recent:[]}),[ready,setReady]=useState(false),[error,setError]=useState(false),[audioError,setAudioError]=useState(false);
 useEffect(()=>{let active=true;void waitForProgressWrites().then(()=>AsyncStorage.getItem(key)).then(raw=>{if(active&&raw){const data=JSON.parse(raw);setHistory({favorites:normalizeChordFavorites(data?.favorites),recent:valid(data?.recent).slice(0,18),popularExpanded:data?.popularExpanded!==false});}}).catch(()=>{if(active)setError(true);}).finally(()=>{if(active)setReady(true);});return()=>{active=false;void audio?.stop().catch(()=>{});};},[]);
 useEffect(()=>{if(ready)void queueProgressOperation(()=>AsyncStorage.setItem(key,JSON.stringify(history))).catch(()=>setError(true));},[history,ready]);
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active')void audio?.stop().catch(()=>{});});return()=>sub.remove();},[]);
 const anchor=useRef({screen:0,card:0,pending:false});
 const catalog=getCatalog();
 const chord=catalog.find(c=>c.id===id)!;
 const expanded=history.popularExpanded!==false;
 const name=(id:string)=>chordName(catalog.find(c=>c.id===id)!,flat).replace('#','♯').replace(/b/g,'♭');
 function choose(next: string, { jump = true, collapsePopular = false, fingering = 0 } = {}) {
   Keyboard.dismiss();
   setId(next);
   setIndex(fingering);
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
 const easy=(s:Shape)=>!s.barre&&Math.max(...s.frets)<=4&&Math.max(...s.fingers)<=3;
 const shapes=chord.shapes.filter(s=>filter==='any'||(filter==='easy'?easy(s):filter==='open'?s.frets.includes(0):filter==='barre'?!!s.barre:!s.barre));
 const shape=shapes[index];
 const chosenFavorite = shape && { chordId: id, frets: shape.frets };
 const chosenKey = chosenFavorite && favoriteKey(chord, chosenFavorite);
 const isChosenFavorite = (item: ChordFavorite) => chosenFavorite && favoriteChordId(item) === id &&
   favoriteKey(chord, item) === chosenKey;
 const favorite = history.favorites.some(isChosenFavorite);
 function toggle() {
   if (!ready || !chosenFavorite) return;
   setHistory(previous => ({
     ...previous,
     favorites: previous.favorites.some(isChosenFavorite)
       ? previous.favorites.filter(item => !isChosenFavorite(item)) : [chosenFavorite, ...previous.favorites],
   }));
 }
 function play(arpeggio:boolean){if(!shape||!audio?.playChord)return;setAudioError(false);void audio.playChord(pitches(shape),arpeggio).catch(()=>setAudioError(true));}
 const formula = chordDegrees(chord.suffix);
 const formulaText = harmonyText[settings.language];
 const spellings = chordNotes(chord, flat);
 const results=query.trim()?searchChords(query):[];
 const group = (ids: string[], onChoose: (id: string) => void = choose) => (
   <View style={styles.group}>{ids.map(c => <Chip key={c} label={name(c)} selected={id===c} onPress={() => onChoose(c)} />)}</View>
 );
 return <View style={styles.screen} onLayout={e=>{anchor.current.screen=e.nativeEvent.layout.y;}}>
   <TextInput accessibilityLabel={t.search} placeholder={t.search} placeholderTextColor={palette.secondary} keyboardAppearance={mode} value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} style={styles.input} />
   {!query.trim() && <View style={styles.group}><Chip label={formulaText.title} onPress={() => openHarmony(id)} /></View>}
   {query.trim()?<View style={styles.group}>{results.length?results.map(c=><Chip key={c.id} label={name(c.id)} onPress={()=>choose(c.id)}/>):<Text style={styles.secondary}>{t.empty}</Text>}</View>:<>
     <ChordSection title={t.popular} expanded={expanded} disabled={!ready}
       onToggle={() => setHistory(h => ({ ...h, popularExpanded: h.popularExpanded === false }))}>
       <ChordGrid options={popular.map(value => ({ value, label: name(value) }))} selected={id}
         onSelect={next => choose(next, { collapsePopular: true })} />
     </ChordSection>
     <View style={styles.card} onLayout={e=>{anchor.current.card=e.nativeEvent.layout.y;if(anchor.current.pending){anchor.current.pending=false;showDetails(anchor.current.screen+anchor.current.card);}}}>
       <View style={styles.headingRow}><Text style={styles.title}>{name(id)}</Text><MotionPressable accessibilityRole="button" accessibilityLabel={favorite?t.remove:t.add} accessibilityState={{selected:favorite,disabled:!ready||!shape}} disabled={!ready||!shape} onPress={toggle} style={styles.chip}><Text style={styles.heading}>{favorite?'♥':'♡'}</Text></MotionPressable></View>
       <Text style={styles.secondary}>{formulaText.formula}</Text>
       <View style={styles.group}>
         {formula.map((degree, i) => <View key={degree} style={styles.formulaTone}>
           <Text style={[styles.formulaDegree,{backgroundColor:chordDegreeColor(degree)}]}>{degree}</Text>
           <Text style={styles.secondary}>{showNoteNames(spellings[i], settings.language)}</Text>
         </View>)}
       </View>
       <View style={ui.card}>
         <MotionPressable accessibilityRole="button" accessibilityLabel={t.filters + ', ' + t[filter]}
           accessibilityState={{ expanded: filtersExpanded }} onPress={() => {
             animateSection();
             setFiltersExpanded(value => !value);
           }} style={ui.row}>
           <Text style={ui.label}>{t.filters}</Text>
           <Text style={styles.filterValue}>{t[filter]}</Text>
           <SettingsChevron expanded={filtersExpanded} />
         </MotionPressable>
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
       {shape?<><ChordDiagram shape={shape} fretLabel={t.fret} degrees={chordShapeDegrees(chord, shape)} />
         {audio?.playChord?<View style={styles.group}><Chip label={'♪ '+t.play} onPress={()=>play(false)}/><Chip label={t.arpeggio} onPress={()=>play(true)}/></View>:<Text style={styles.secondary}>{t.unavailable}</Text>}
         {audioError&&<Text style={styles.secondary}>{t.unavailable}</Text>}
         <Text style={[styles.secondary,{textAlign:'center'}]}>{[easy(shape)?t.easy:'',shape.frets.includes(0)?t.open:'',shape.barre?t.barre:t.noBarre].filter(Boolean).join(' · ')}</Text>
         <View style={styles.headingRow}><MotionPressable disabled={index===0} accessibilityRole="button" accessibilityLabel={t.previous} accessibilityState={{disabled:index===0}} onPress={()=>{setIndex(i=>i-1);void audio?.stop().catch(()=>{});}} style={[styles.chip,index===0&&styles.disabled]}><Text style={styles.heading}>‹</Text></MotionPressable><Text style={styles.secondary}>{t.shapes} {index+1} / {shapes.length}</Text><MotionPressable disabled={index===shapes.length-1} accessibilityRole="button" accessibilityLabel={t.next} accessibilityState={{disabled:index===shapes.length-1}} onPress={()=>{setIndex(i=>i+1);void audio?.stop().catch(()=>{});}} style={[styles.chip,index===shapes.length-1&&styles.disabled]}><Text style={styles.heading}>›</Text></MotionPressable></View>
       </>:<Text style={styles.secondary}>{t.noShapes}</Text>}
       {(chord.suffix === '' || chord.suffix === 'm') && <View style={styles.group}>
         <Chip label={theoryLesson(settings.language, 'triads').title} onPress={() => openChordTheory(id, 'triads')} />
       </View>}
       {seventhTypes.some(suffix => suffix === chord.suffix) && <View style={styles.group}>
         <Chip label={theoryLesson(settings.language, 'sevenths').title} onPress={() => openChordTheory(id, 'sevenths')} />
       </View>}
     </View>
     {history.favorites.length > 0 && <ChordSection title={t.favorites} expanded={favoritesExpanded}
       onToggle={() => setFavoritesExpanded(value => !value)}>
       <View style={styles.group}>{history.favorites.map(item => {
         const chordId = favoriteChordId(item);
         const savedChord = catalog.find(value => value.id === chordId)!;
         const fingering = favoriteFingering(savedChord, item);
         const savedShape = savedChord.shapes[fingering];
         const label = savedShape ? `${name(chordId)} · ${t.fret} ${chordDiagramStart(savedShape.frets)}` : name(chordId);
         return <Chip key={favoriteKey(savedChord, item)} label={label} selected={isChosenFavorite(item)}
           onPress={() => choose(chordId, { fingering })} />;
       })}</View>
     </ChordSection>}
     {history.recent.length > 0 && <ChordSection title={t.recent} expanded={recentExpanded}
       onToggle={() => setRecentExpanded(value => !value)}>
       {group(history.recent)}
     </ChordSection>}
     <Text style={styles.heading}>{t.all}</Text>
     <Text accessibilityRole="header" style={styles.secondary}>{t.root}</Text>
     <ChordGrid selected={roots[chord.root]} onSelect={root => choose(root + chord.suffix, { jump: false })}
       options={roots.map((value, index) => ({ value, label: noteLabel(index, flat ? 'flat' : 'sharp') }))} />
     <Text accessibilityRole="header" style={styles.secondary}>{t.quality}</Text>
     <ChordGrid kind="types" selected={chord.suffix} onSelect={suffix => choose(roots[chord.root] + suffix)}
       options={chordTypes.map(([value]) => ({
         value, label: value === '' ? t.major : value === 'm' ? t.minor : value.replace('b', '♭'),
       }))} />

   </>}
   {error&&<Text style={styles.secondary}>{t.storage}</Text>}
 </View>;
}
const useStyles = themedStyles(palette => StyleSheet.create({
 screen:{gap:space.md},card:{backgroundColor:palette.surface,borderRadius:radius.lg,padding:space.md,gap:space.md,borderWidth:StyleSheet.hairlineWidth,borderColor:palette.border},
 input:{backgroundColor:palette.surface,borderRadius:radius.md,borderColor:palette.border,borderWidth:1,minHeight:48,paddingHorizontal:space.md,color:palette.ink,fontSize:17},
 formulaDegree:{...type.caption,color:'#FFFFFF',fontWeight:'700',borderRadius:radius.sm,paddingHorizontal:space.sm,paddingVertical:space.xs},
 formulaTone:{backgroundColor:palette.tint,borderRadius:radius.sm,padding:space.sm,alignItems:'center'},
 filterValue:{...type.caption,color:palette.secondary,flexShrink:1,textAlign:'right'},
 headingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:44,gap:space.sm},heading:{...type.heading,color:palette.ink,flexShrink:1},title:{...type.title,color:palette.ink},secondary:{...type.caption,color:palette.secondary},
 gridChip:{paddingHorizontal:space.xs},gridChipText:{textAlign:'center'},
 grid:{gap:space.sm},gridRow:{flexDirection:'row',justifyContent:'center',gap:space.sm},
 group:{flexDirection:'row',flexWrap:'wrap',gap:space.sm},chip:{minHeight:44,minWidth:44,paddingHorizontal:space.md,paddingVertical:space.sm,borderRadius:radius.sm,backgroundColor:palette.tint,justifyContent:'center',alignItems:'center'},selected:{backgroundColor:palette.accent},chipText:{...type.body,color:palette.ink},selectedText:{color:palette.onAccent},disabled:{opacity:.35},
}));
