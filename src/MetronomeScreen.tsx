import { themedStyles } from './theme';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Language } from './music';
import { beatsInBar, exerciseSettings, initialMetronome, maxTapInterval, maxTempo, meters, minTapInterval, minTempo, normalizeMetronome, rhythmPresets, tappedTempo, tempo } from './metronome';
import type { MetronomeSettings, Subdivision } from './metronome';
import { ThemedSwitch } from './settingsUI';
import { MetronomePresets } from './MetronomePresets';
import { metronomeTranslations } from './metronomeTranslations';
import { useMetronomePlayback } from './useMetronomePlayback';
import { TempoDial } from './TempoDial';

const key = 'metronome-settings.v1';

function Button({ label, accessibilityLabel, selected, disabled, stopping, onPress }: {label: string; accessibilityLabel?: string; selected?: boolean; disabled?: boolean; stopping?: boolean; onPress(): void}) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{selected, disabled}} disabled={disabled} onPress={onPress}
    style={[styles.button, selected && styles.selected, stopping && styles.stopButton, disabled && styles.disabled]}><Text style={[styles.buttonText, selected && styles.selectedText, stopping && styles.stopText]}>{label}</Text></Pressable>;
}

export function MetronomeScreen({ language, onDialAdjustingChange }: {
  language: Language;
  onDialAdjustingChange: (adjusting: boolean) => void;
}) {
  const styles = useStyles();
  const t = metronomeTranslations[language];
  const [settings, setSettings] = useState(initialMetronome);
  const [previewBpm, setPreviewBpm] = useState<number>();
  const [ready, setReady] = useState(false);
  const [practice, setPractice] = useState(false);
  const [exercise, setExercise] = useState<number>();
  const [exerciseTempos, setExerciseTempos] = useState<Record<number, number>>({});
  const { available, playing, busy, error, beat, active, pending, start: startPlayback, stop } = useMetronomePlayback();
  const taps = useRef<number[]>([]);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (mounted && raw) setSettings(normalizeMetronome(JSON.parse(raw)));
    }).catch(() => {}).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => { if (ready) void AsyncStorage.setItem(key, JSON.stringify(settings)).catch(() => {}); }, [settings, ready]);

  const tempoLocked = !ready || busy;
  const adjusting = previewBpm !== undefined;
  const locked = tempoLocked || playing || adjusting;
  const change = (next: Partial<MetronomeSettings>) => {
    if (locked || pending.current) return;
    if (next.bpm !== undefined && exercise !== undefined) {
      setExerciseTempo(exercise, next.bpm);
      return;
    }
    setExercise(undefined);
    setSettings(value => normalizeMetronome({...value, ...next}));
  };
  const start = (next: MetronomeSettings = settings, restart = false) => {
    if (ready) void startPlayback(next, restart);
  };
  const tap = () => {
    const now = Date.now();
    if (taps.current.length && (now - taps.current[taps.current.length-1] > maxTapInterval || now - taps.current[taps.current.length-1] < minTapInterval)) taps.current = [];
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
    if (tempoLocked || adjusting || pending.current || !available) return;
    const next = exerciseSettings(settings, index, exerciseTempos[index]);
    setSettings(next);
    setExercise(index);
    void start(next, active.current);
  };
  const commitTempo = (value: number) => {
    if (tempoLocked || pending.current) return;
    const bpm = tempo(value);
    if (bpm === settings.bpm) return;
    if (exercise !== undefined) {
      setExerciseTempo(exercise, bpm);
      return;
    }
    const next = { ...settings, bpm };
    setSettings(next);
    if (active.current) start(next, true);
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
    <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.big}>{previewBpm ?? settings.bpm}<Text style={styles.bpmUnit}> BPM</Text></Text>
    <View style={styles.beatRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{Array.from({length:count},(_,i) => {
      const current = playing && beat.beat === i;
      const accented = settings.accent && i === 0;
      return <View key={i} style={styles.beatGroup}>
        <View style={[styles.beatCircle, current && (accented ? styles.accent : styles.selected)]}>
          <Text style={[styles.buttonText, current && (accented ? styles.accentText : styles.selectedText)]}>{settings.meter === '6/8' ? i * 3 + 1 : i + 1}</Text>
        </View>
        <View style={styles.dots}>{Array.from({length:settings.subdivision},(_,j) =>
          <View key={j} style={[styles.dot, current && beat.subdivision === j && styles.dotOn]}/>)}</View>
      </View>;
    })}</View>
    <TempoDial bpm={settings.bpm} preview={previewBpm} label={t.speed} hint={t.dialHint}
      disabled={tempoLocked} onPreview={setPreviewBpm} onCommit={commitTempo} onAdjustingChange={onDialAdjustingChange}
      transport={
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? t.stop : t.start}
          accessibilityState={{ disabled: !available || tempoLocked || adjusting }}
          disabled={!available || tempoLocked || adjusting}
          onPress={() => { if (playing) void stop(); else start(); }}
          style={({ pressed }) => [styles.transport, playing ? styles.stopButton : styles.selected,
            (!available || tempoLocked || adjusting) && styles.disabled, pressed && styles.transportPressed]}>
          <View pointerEvents="none" style={playing ? styles.stopIcon : styles.playIcon} />
        </Pressable>
      } />
    <View style={styles.tempoActions}>
      <Button label="−1" accessibilityLabel={`${t.speed} −1 BPM`}
        disabled={tempoLocked || adjusting || settings.bpm <= minTempo} onPress={() => commitTempo(settings.bpm - 1)} />
      <Pressable accessibilityRole="button" accessibilityLabel={t.tap} accessibilityHint={t.tapHint}
        accessibilityState={{ disabled: locked }} disabled={locked} onPress={tap}
        style={({ pressed }) => [styles.tapArea, pressed && styles.tapPressed, locked && styles.disabled]}>
        <Text style={styles.buttonText}>{t.tap}</Text>
      </Pressable>
      <Button label="+1" accessibilityLabel={`${t.speed} +1 BPM`}
        disabled={tempoLocked || adjusting || settings.bpm >= maxTempo} onPress={() => commitTempo(settings.bpm + 1)} />
    </View>
    {!available && <Text style={styles.muted}>{t.unavailable}</Text>}
    {error && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.error}</Text>}
    <Text style={styles.label}>{t.meter}</Text>
    <View style={styles.row}>{meters.map(meter=><Button key={meter} label={meter} selected={settings.meter===meter} disabled={locked} onPress={()=>change({meter,subdivision:meter==='6/8'?3:settings.subdivision})}/>)}</View>
    <Text style={styles.muted}>{t.meters[meters.indexOf(settings.meter)]}</Text>
    <Text style={styles.label}>{t.division}</Text>
    <View style={styles.row}>{divisions.map(n=><Button key={n} label={String(n)} selected={settings.subdivision===n} disabled={locked} onPress={()=>change({subdivision:n})}/>)}</View>
    <Text style={styles.muted}>{t.divisions[settings.subdivision-1]}</Text>
    <View style={[styles.row,{alignItems:'center'}]}><Text style={[styles.label,{flex:1}]}>{t.accent}</Text><ThemedSwitch accessibilityLabel={t.accent} value={settings.accent} disabled={locked} onValueChange={accent=>change({accent})}/></View>
    <MetronomePresets language={language} settings={settings} canSave={ready && !busy && !adjusting}
      canPlay={available && ready && !busy && !adjusting} canSetTempo={!locked}
      onSetTempo={bpm => change({ bpm })} onPlay={next => {
        if (pending.current || adjusting) return;
        setPractice(false);
        setExercise(undefined);
        setSettings(next);
        void start(next, active.current);
      }} />
    {practice && <>
      <Text style={styles.label}>{t.choose}</Text>
      {rhythmPresets.map((item,i)=><View key={item.id} style={styles.exercise}>
        <Text style={styles.label}>{t.exercises[i][0]} · {exerciseTempos[i] ?? item.bpm} BPM</Text>
        <Text style={styles.muted}>{t.exercises[i][1]}</Text>
        <Text style={styles.muted}>{t.speed}</Text>
        <View style={styles.row}>
          <Button label="−5" disabled={tempoLocked || adjusting || (exerciseTempos[i] ?? item.bpm) <= minTempo} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)-5)}/>
          <Button label="−1" disabled={tempoLocked || adjusting || (exerciseTempos[i] ?? item.bpm) <= minTempo} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)-1)}/>
          <Button label="+1" disabled={tempoLocked || adjusting || (exerciseTempos[i] ?? item.bpm) >= maxTempo} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)+1)}/>
          <Button label="+5" disabled={tempoLocked || adjusting || (exerciseTempos[i] ?? item.bpm) >= maxTempo} onPress={()=>setExerciseTempo(i,(exerciseTempos[i] ?? item.bpm)+5)}/>
        </View>
        <View style={styles.row}>{item.pattern.map((stroke,j) => {
          const current = exercise === i && playing && beat.beat * settings.subdivision + beat.subdivision === j;
          return <View key={j} style={[styles.stroke, current && styles.selected]}>
            <Text style={[styles.muted, current && styles.selectedText]}>{j % item.subdivision === 0 ? Math.floor(j / item.subdivision) + 1 : '+'}</Text>
            <Text style={[styles.buttonText, current && styles.selectedText]}>{exercise === i && pattern ? pattern[j] : stroke}</Text>
          </View>;
        })}</View>
        {'nextPattern' in item && <Text style={styles.muted}>Am → Em → Am</Text>}
        <Button label={exercise===i && playing ? t.stop : t.apply} selected={exercise===i} stopping={exercise===i && playing} disabled={tempoLocked || adjusting || !available} onPress={()=>{ if (exercise===i && playing) void stop(); else apply(i); }}/>
      </View>)}
      <Text style={styles.muted}>{t.count}</Text>
    </>}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  panel:{backgroundColor:palette.surface,borderColor:palette.border,borderWidth:StyleSheet.hairlineWidth,borderRadius:20,padding:16,gap:12},
  row:{flexDirection:'row',gap:6,alignItems:'stretch'},
  button:{flexGrow:1,flexBasis:0,minWidth:44,minHeight:46,padding:6,borderRadius:10,backgroundColor:palette.tint,justifyContent:'center',alignItems:'center'},
  transport:{width:64,height:64,borderRadius:32,justifyContent:'center',alignItems:'center'},
  transportPressed:{opacity:0.8},
  stopButton:{backgroundColor:palette.error},
  playIcon:{width:0,height:0,marginLeft:4,borderTopWidth:13,borderBottomWidth:13,borderLeftWidth:21,borderTopColor:'transparent',borderBottomColor:'transparent',borderLeftColor:palette.onAccent},
  stopIcon:{width:22,height:22,borderRadius:3,backgroundColor:palette.onError},
  tempoActions:{flexDirection:'row',alignItems:'center',gap:6},
  tapArea:{flexGrow:4,flexBasis:0,minHeight:56,justifyContent:'center',alignItems:'center',borderRadius:10,borderWidth:1,borderColor:palette.border,padding:6},
  tapPressed:{backgroundColor:palette.track},
  selected:{backgroundColor:palette.accent},selectedText:{color:palette.onAccent},
  stopText:{color:palette.onError},accentText:{color:'#14271D'},disabled:{opacity:0.6},
  buttonText:{color:palette.ink,fontSize:15,fontWeight:'700',textAlign:'center'},
  label:{color:palette.ink,fontSize:17,fontWeight:'700'},
  muted:{color:palette.secondary,fontSize:14,lineHeight:20},
  big:{color:palette.ink,fontSize:46,fontWeight:'800',textAlign:'center',fontVariant:['tabular-nums']},
  bpmUnit:{color:palette.secondary,fontSize:16,fontWeight:'700'},
  beatRow:{flexDirection:'row',alignSelf:'center',gap:12},
  beatGroup:{minWidth:34,alignItems:'center',gap:7},beatCircle:{width:34,height:34,borderRadius:17,backgroundColor:palette.tint,alignItems:'center',justifyContent:'center'},
  accent:{backgroundColor:palette.gold},dots:{flexDirection:'row',gap:4},dot:{width:7,height:7,borderRadius:4,backgroundColor:palette.secondary},dotOn:{backgroundColor:palette.warning,transform:[{scale:1.45}]},
  exercise:{backgroundColor:palette.tint,borderRadius:12,padding:10,gap:8},stroke:{flex:1,alignItems:'center',borderRadius:7,paddingVertical:5}
}));
