import { useEffect, useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { Language } from './music';
import { beatsInBar, exerciseSettings, initialMetronome, meters, normalizeMetronome, rhythmPresets, tappedTempo, tempo } from './metronome';
import type { MetronomeSettings, Subdivision } from './metronome';
import { MetronomePresets } from './MetronomePresets';
import { metronomeTranslations } from './metronomeTranslations';

type Beat = {beat: number; subdivision: number; bar: number};
const native = requireOptionalNativeModule<{
  start(bpm: number, beats: number, subdivision: number, accent: boolean): Promise<void>;
  stop(): Promise<void>;
  addListener(event: 'onBeat', listener: (beat: Beat) => void): {remove(): void};
}>('Metronome');
const key = 'metronome-settings.v1';

function Button({ label, selected, disabled, stopping, onPress }: {label: string; selected?: boolean; disabled?: boolean; stopping?: boolean; onPress(): void}) {
  return <Pressable accessibilityRole="button" accessibilityState={{selected, disabled}} disabled={disabled} onPress={onPress}
    style={[styles.button, selected && styles.selected, stopping && styles.stopButton, disabled && styles.disabled]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export function MetronomeScreen({language}: {language: Language}) {
  const t = metronomeTranslations[language];
  const [settings, setSettings] = useState(initialMetronome);
  const [ready, setReady] = useState(false);
  const [practice, setPractice] = useState(false);
  const [exercise, setExercise] = useState<number>();
  const [exerciseTempos, setExerciseTempos] = useState<Record<number, number>>({});
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [beat, setBeat] = useState<Beat>({beat: -1, subdivision: -1, bar: 0});
  const mounted = useRef(false);
  const generation = useRef(0);
  const active = useRef(false);
  const taps = useRef<number[]>([]);
  const pending = useRef(false);
  const operations = useRef<Promise<void>>(Promise.resolve());
  const enqueue = (operation: () => Promise<void>) => {
    const result = operations.current.then(operation);
    operations.current = result.catch(() => {});
    return result;
  };
  const stop = async () => {
    generation.current++;
    active.current = false;
    pending.current = false;
    if (mounted.current) { setPlaying(false); setBusy(false); setBeat({beat:-1, subdivision:-1, bar:0}); }
    await enqueue(async () => { await native?.stop(); }).catch(() => {});
  };

  useEffect(() => {
    mounted.current = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (mounted.current && raw) setSettings(normalizeMetronome(JSON.parse(raw)));
    }).catch(() => {}).finally(() => { if (mounted.current) setReady(true); });
    const sub = native?.addListener('onBeat', value => { if(active.current) setBeat(value); });
    const lifecycle = AppState.addEventListener('change', state => { if(state !== 'active') void stop(); });
    return () => { mounted.current = false; sub?.remove(); lifecycle.remove(); void stop(); };
  }, []);
  useEffect(() => { if (ready) void AsyncStorage.setItem(key, JSON.stringify(settings)).catch(() => {}); }, [settings, ready]);

  const locked = !ready || playing || busy;
  const change = (next: Partial<MetronomeSettings>) => {
    if (locked || pending.current) return;
    if (next.bpm !== undefined && exercise !== undefined) {
      setExerciseTempo(exercise, next.bpm);
      return;
    }
    setExercise(undefined);
    setSettings(value => normalizeMetronome({...value, ...next}));
  };
  const start = async (next: MetronomeSettings = settings, restart = false) => {
    if (!native || !ready || pending.current || (!restart && active.current)) return;
    const token = ++generation.current;
    pending.current = true;
    setBusy(true); setError(false); active.current = false;
    setPlaying(false); setBeat({beat:-1, subdivision:-1, bar:0});
    try {
      await enqueue(async () => {
        if (token !== generation.current || !mounted.current) return;
        active.current = true;
        await native.start(next.bpm, beatsInBar(next.meter), next.subdivision, next.accent);
      });
      if (token !== generation.current || !mounted.current) return;
      setPlaying(true);
    } catch { if (mounted.current && token === generation.current) { active.current = false; setError(true); } }
    finally { if (mounted.current && token === generation.current) { pending.current = false; setBusy(false); } }
  };
  const tap = () => {
    const now = Date.now();
    if (taps.current.length && (now - taps.current[taps.current.length-1] > 2000 || now - taps.current[taps.current.length-1] < 250)) taps.current = [];
    taps.current = [...taps.current,now].slice(-5);
    const value = tappedTempo(taps.current);
    if (value !== null) change({bpm:value});
  };
  const setExerciseTempo = (index: number, value: number) => {
    if (!ready || busy || pending.current) return;
    const bpm = tempo(value);
    if (bpm === (exerciseTempos[index] ?? rhythmPresets[index].bpm) && (exercise !== index || bpm === settings.bpm)) return;
    setExerciseTempos(old => ({...old, [index]:bpm}));
    if (exercise === index) {
      const next = exerciseSettings(settings, index, bpm);
      setSettings(next);
      if (active.current) void start(next, true);
    }
  };
  const apply = (index: number) => {
    if (!ready || busy || pending.current || !native) return;
    const next = exerciseSettings(settings, index, exerciseTempos[index]);
    setSettings(next);
    setExercise(index);
    void start(next, active.current);
  };
  const preset = exercise === undefined ? undefined : rhythmPresets[exercise];
  const pattern = preset && ('nextPattern' in preset && beat.bar % 2 === 1 ? preset.nextPattern : preset.pattern);
  const count = beatsInBar(settings.meter);
  const divisions: Subdivision[] = settings.meter === '6/8' ? [1,3] : [1,2,3,4];

  return <View style={styles.panel}>
    <View style={styles.row}>
      <Button label={t.regular} selected={!practice} onPress={()=>setPractice(false)}/>
      <Button label={t.practice} selected={practice} onPress={()=>setPractice(true)}/>
    </View>
    <Text style={styles.big}>{settings.bpm} BPM</Text>
    <MetronomePresets language={language} settings={settings} canSave={ready && !busy}
      canPlay={!!native && ready && !busy} onPlay={next => {
        if (pending.current) return;
        setPractice(false);
        setExercise(undefined);
        setSettings(next);
        void start(next, active.current);
      }} transport={(
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? t.stop : t.start}
          disabled={!native || busy || !ready}
          onPress={() => void (playing ? stop() : start())}
          style={({ pressed }) => [styles.transport, playing ? styles.stopButton : styles.selected,
            (!native || busy || !ready) && styles.disabled, pressed && styles.transportPressed]}>
          <View style={playing ? styles.stopIcon : styles.playIcon} />
          <Text style={styles.transportText}>{playing ? t.stop : t.start}</Text>
        </Pressable>
      )} />
    <View style={styles.row}>
      <Button label="−5" disabled={locked} onPress={()=>change({bpm:tempo(settings.bpm-5)})}/>
      <Button label="−1" disabled={locked} onPress={()=>change({bpm:tempo(settings.bpm-1)})}/>
      <Button label="+1" disabled={locked} onPress={()=>change({bpm:tempo(settings.bpm+1)})}/>
      <Button label="+5" disabled={locked} onPress={()=>change({bpm:tempo(settings.bpm+5)})}/>
    </View>
    <View style={styles.row}>{[40,60,80,100,120].map(bpm=><Button key={bpm} label={String(bpm)} selected={settings.bpm===bpm} disabled={locked} onPress={()=>change({bpm})}/>)}</View>
    <Pressable accessibilityRole="button" accessibilityLabel={t.tap} accessibilityHint={t.tapHint}
      accessibilityState={{disabled:locked}} disabled={locked} onPress={tap}
      style={({pressed})=>[styles.tapArea, pressed && styles.tapPressed, locked && styles.disabled]}>
      <View style={styles.tapIcon}><Text style={styles.tapIconText}>◎</Text></View>
      <Text style={styles.tapTitle}>{t.tap}</Text>
      <Text style={styles.tapHint}>{t.tapHint}</Text>
    </Pressable>
    <Text style={styles.label}>{t.meter}</Text>
    <View style={styles.row}>{meters.map(meter=><Button key={meter} label={meter} selected={settings.meter===meter} disabled={locked} onPress={()=>change({meter,subdivision:meter==='6/8'?3:settings.subdivision})}/>)}</View>
    <Text style={styles.muted}>{t.meters[meters.indexOf(settings.meter)]}</Text>
    <View style={styles.row}>{Array.from({length:count},(_,i)=><View key={i} style={styles.beatGroup}>
      <View style={[styles.beatCircle, playing && beat.beat===i && (settings.accent && i===0 ? styles.accent : styles.selected)]}><Text style={styles.buttonText}>{settings.meter==='6/8'?i*3+1:i+1}</Text></View>
      <View style={styles.dots}>{Array.from({length:settings.subdivision},(_,j)=><View key={j} style={[styles.dot, playing && beat.beat===i && beat.subdivision===j && styles.dotOn]}/>)}</View>
    </View>)}</View>
    <Text style={styles.label}>{t.division}</Text>
    <View style={styles.row}>{divisions.map(n=><Button key={n} label={String(n)} selected={settings.subdivision===n} disabled={locked} onPress={()=>change({subdivision:n})}/>)}</View>
    <Text style={styles.muted}>{t.divisions[settings.subdivision-1]}</Text>
    <View style={[styles.row,{alignItems:'center'}]}><Text style={[styles.label,{flex:1}]}>{t.accent}</Text><Switch accessibilityLabel={t.accent} value={settings.accent} disabled={locked} onValueChange={accent=>change({accent})}/></View>
    {!native && <Text style={styles.muted}>{t.unavailable}</Text>}
    {error && <Text style={styles.muted}>{t.error}</Text>}
    <Text style={styles.muted}>{t.hint}</Text>
    {practice && <>
      <Text style={styles.label}>{t.choose}</Text>
      {rhythmPresets.map((item,i)=><View key={item.id} style={styles.exercise}>
        <Text style={styles.label}>{t.exercises[i][0]} · {exerciseTempos[i] ?? item.bpm} BPM</Text>
        <Text style={styles.muted}>{t.exercises[i][1]}</Text>
        <Text style={styles.muted}>{t.speed}</Text>
        <View style={styles.row}>
          <Button label="−5" disabled={!ready || busy || (exerciseTempos[i] ?? item.bpm)<=30} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)-5)}/>
          <Button label="−1" disabled={!ready || busy || (exerciseTempos[i] ?? item.bpm)<=30} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)-1)}/>
          <Button label="+1" disabled={!ready || busy || (exerciseTempos[i] ?? item.bpm)>=240} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)+1)}/>
          <Button label="+5" disabled={!ready || busy || (exerciseTempos[i] ?? item.bpm)>=240} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)+5)}/>
        </View>
        <View style={styles.row}>{item.pattern.map((stroke,j)=><View key={j} style={[styles.stroke, exercise===i && playing && beat.beat*settings.subdivision+beat.subdivision===j && styles.selected]}><Text style={styles.muted}>{j%item.subdivision===0?Math.floor(j/item.subdivision)+1:'+'}</Text><Text style={styles.buttonText}>{exercise===i && pattern?pattern[j]:stroke}</Text></View>)}</View>
        {'nextPattern' in item && <Text style={styles.muted}>Am → Em → Am</Text>}
        <Button label={exercise===i && playing ? t.stop : t.apply} selected={exercise===i} stopping={exercise===i && playing} disabled={!ready || busy || !native} onPress={()=>{ if (exercise===i && playing) void stop(); else apply(i); }}/>
      </View>)}
      <Text style={styles.muted}>{t.count}</Text>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  panel:{backgroundColor:'#102E25',borderRadius:20,padding:16,gap:12},
  row:{flexDirection:'row',gap:6,alignItems:'stretch'},
  button:{flexGrow:1,flexBasis:0,minHeight:46,padding:6,borderRadius:10,backgroundColor:'#24463A',justifyContent:'center',alignItems:'center'},
  transport:{minHeight:54,borderRadius:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,padding:10},
  transportPressed:{opacity:0.8},
  stopButton:{backgroundColor:'#9E4444'},
  transportText:{color:'#F5F0DA',fontSize:18,fontWeight:'700'},
  playIcon:{width:0,height:0,borderTopWidth:10,borderBottomWidth:10,borderLeftWidth:17,borderTopColor:'transparent',borderBottomColor:'transparent',borderLeftColor:'#F5F0DA'},
  stopIcon:{width:18,height:18,borderRadius:2,backgroundColor:'#F5F0DA'},
  tapArea:{minHeight:144,borderWidth:2,borderStyle:'dashed',borderColor:'#79A98D',borderRadius:16,backgroundColor:'#24463A',alignItems:'center',justifyContent:'center',padding:12,gap:6},
  tapPressed:{backgroundColor:'#327D5B',borderColor:'#E5BC7D'},
  tapIcon:{width:40,height:40,alignItems:'center',justifyContent:'center'},
  tapIconText:{color:'#E5BC7D',fontSize:34,lineHeight:40},
  tapTitle:{color:'#F5F0DA',fontSize:19,fontWeight:'700',textAlign:'center'},
  tapHint:{color:'#C0D3C5',fontSize:14,textAlign:'center'},
  selected:{backgroundColor:'#327D5B'},disabled:{opacity:0.6},
  buttonText:{color:'#F5F0DA',fontSize:15,fontWeight:'700',textAlign:'center'},
  label:{color:'#F5F0DA',fontSize:17,fontWeight:'700'},
  muted:{color:'#C0D3C5',fontSize:14,lineHeight:20},
  big:{color:'#F5F0DA',fontSize:48,fontWeight:'800',textAlign:'center'},
  beatGroup:{flex:1,alignItems:'center',gap:7},beatCircle:{width:44,height:44,borderRadius:22,backgroundColor:'#24463A',alignItems:'center',justifyContent:'center'},
  accent:{backgroundColor:'#9A7036'},dots:{flexDirection:'row',gap:4},dot:{width:7,height:7,borderRadius:4,backgroundColor:'#526B60'},dotOn:{backgroundColor:'#E5BC7D'},
  exercise:{backgroundColor:'#24463A',borderRadius:12,padding:10,gap:8},stroke:{flex:1,alignItems:'center',borderRadius:7,paddingVertical:5}
});
