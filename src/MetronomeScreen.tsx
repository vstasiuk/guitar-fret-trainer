import { themedStyles } from './theme';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { MotionPressable } from './MotionPressable';
import type { Language } from './music';
import { beatSound, beatsInBar, withBeatSound, rhythmExerciseSettings, initialMetronome, maxTapInterval, maxTempo, meters, minTapInterval, minTempo, normalizeMetronome, rhythmPresets, tappedTempo, tempo } from './metronome';
import type { MetronomeSettings, StrummingExerciseId, Subdivision } from './metronome';
import { ThemedSwitch } from './settingsUI';
import { MetronomePresets } from './MetronomePresets';
import { metronomeExerciseText, metronomeTranslations } from './metronomeTranslations';
import { useMetronomePlayback } from './useMetronomePlayback';
import { TempoDial } from './TempoDial';
import { MetronomeClicks } from './MetronomeClicks';
import { RhythmPattern } from './RhythmPattern';
import { MetronomeTrackPanel } from './MetronomeTrackPanel';
import { metronomeTrackTranslations } from './metronomeTrackTranslations';
import type { MetronomeTrack } from './metronomeTracks';

const key = 'metronome-settings.v1';
const ignoreDialAdjustment = () => {};
type MetronomeTab = 'regular' | 'practice' | 'tracks';

function Button({ label, accessibilityLabel, selected, disabled, stopping, tab, expanded, onPress }: {label: string; accessibilityLabel?: string; selected?: boolean; disabled?: boolean; stopping?: boolean; tab?: boolean; expanded?: boolean; onPress(): void}) {
  const styles = useStyles();
  return <MotionPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{selected, disabled, expanded}} disabled={disabled} onPress={onPress}
    style={[styles.button, tab && styles.tab, selected && styles.selected, stopping && styles.stopButton, disabled && styles.disabled]}><Text style={[styles.buttonText, selected && styles.selectedText, stopping && styles.stopText]}>{label}</Text></MotionPressable>;
}

export function MetronomeScreen({ language, onDialAdjustingChange = ignoreDialAdjustment, focusedExercise }: {
  language: Language;
  onDialAdjustingChange?: (adjusting: boolean) => void;
  focusedExercise?: StrummingExerciseId;
}) {
  const styles = useStyles();
  const t = metronomeTranslations[language];
  const [settings, setSettings] = useState(initialMetronome);
  const latestSettings = useRef(initialMetronome);
  const presetSettings = useRef<MetronomeSettings>(undefined);
  const [previewBpm, setPreviewBpm] = useState<number>();
  const [ready, setReady] = useState(!!focusedExercise);
  const [tab, setTab] = useState<MetronomeTab>(focusedExercise ? 'practice' : 'regular');
  const [track, setTrack] = useState<MetronomeTrack>();
  const trackTab = tab === 'tracks';
  const [exercise, setExercise] = useState(() => focusedExercise
    ? rhythmPresets.findIndex(item => item.id === focusedExercise) : 0);
  const [showExercises, setShowExercises] = useState(false);
  const [tutorialError, setTutorialError] = useState<string>();
  const [exerciseTempos, setExerciseTempos] = useState<Record<number, number>>({});
  const { available, tracksAvailable, playing, busy, error, beat, active, pending, start: startPlayback, startTrack, update, stop } = useMetronomePlayback();
  const taps = useRef<number[]>([]);
  const exerciseBpm = exerciseTempos[exercise] ?? rhythmPresets[exercise].bpm;


  useEffect(() => {
    if (focusedExercise) return;
    let mounted = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (mounted && raw) saveSettings(normalizeMetronome(JSON.parse(raw)));
    }).catch(() => {}).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, [focusedExercise]);
  useEffect(() => {
    if (ready && !focusedExercise) void AsyncStorage.setItem(key, JSON.stringify(settings)).catch(() => {});
  }, [settings, ready, focusedExercise]);

  useEffect(() => {
    if (!playing) return;
    if (tab === 'practice') {
      update(rhythmExerciseSettings(exercise, exerciseBpm), exercise, true);
    } else if (tab === 'regular') {
      const bpm = previewBpm ?? settings.bpm;
      const onBeat = bpm === settings.bpm && settings === presetSettings.current;
      update({ ...settings, bpm }, undefined, onBeat);
    }
  }, [exercise, exerciseBpm, playing, previewBpm, settings, tab, update]);

  const runningTrack = playing || busy ? track : undefined;
  const transportLocked = !ready || busy;
  const tempoLocked = transportLocked || !!runningTrack;
  const adjusting = previewBpm !== undefined;
  const locked = tempoLocked || adjusting;

  function saveSettings(next: MetronomeSettings) {
    latestSettings.current = next;
    setSettings(next);
  }

  function change(patch: Partial<MetronomeSettings>) {
    if (locked || pending.current) return;
    saveSettings(normalizeMetronome({ ...latestSettings.current, ...patch }));
  }

  function selectMeter(meter: MetronomeSettings['meter']) {
    if (meter === latestSettings.current.meter) return;
    change({ meter, subdivision: meter === '6/8' ? 3 : latestSettings.current.subdivision });
  }

  function tap() {
    const now = Date.now();
    const interval = now - (taps.current.at(-1) ?? 0);
    if (interval > maxTapInterval || interval < minTapInterval) taps.current = [];
    taps.current = [...taps.current, now].slice(-5);
    const value = tappedTempo(taps.current);
    if (value !== null) commitTempo(value);
  }

  function stepExerciseTempo(delta: number) {
    if (tempoLocked || pending.current) return;
    setExerciseTempos(previous => ({
      ...previous, [exercise]: tempo((previous[exercise] ?? rhythmPresets[exercise].bpm) + delta),
    }));
  }

  function apply(next: MetronomeSettings) {
    if (locked || pending.current || !available) return;
    presetSettings.current = next;
    saveSettings(next);
    if (!active.current) startPlayback(next);
  }

  function commitTempo(value: number) {
    if (tempoLocked || pending.current) return;
    const bpm = tempo(value);
    if (bpm !== latestSettings.current.bpm) saveSettings({ ...latestSettings.current, bpm });
  }

  function selectTab(next: MetronomeTab) {
    if (tab === next || adjusting) return;
    void stop();
    setTrack(undefined);
    setShowExercises(false);
    setTab(next);
  }

  function selectExercise(index: number) {
    if (exercise !== index) {
      void stop();
      setExercise(index);
    }
    setShowExercises(false);
  }

  const audibleBeat = playing && beat.beat >= 0 ? beat : undefined;
  const displayMeter = audibleBeat?.meter ?? settings.meter;
  const displayDivisions = audibleBeat?.divisions ?? settings.subdivision;
  const count = beatsInBar(displayMeter);
  const divisions: Subdivision[] = settings.meter === '6/8' ? [1,3] : [1,2,3,4];

  function playTrack(next: MetronomeTrack) {
    if (!tracksAvailable || !ready || active.current || pending.current) return;
    setTrack(next);
    startTrack(next);
  }

  function startRegular() {
    setTrack(undefined);
    startPlayback(latestSettings.current);
  }

  function renderExercise() {
    const item = rhythmPresets[exercise];
    const bpm = exerciseBpm;
    const audible = audibleBeat?.exercise === exercise;
    const nextBar = audible && 'nextPattern' in item && audibleBeat.bar % 2 === 1;
    const pattern: readonly string[] = nextBar ? item.nextPattern : item.pattern;
    const activeStep = audible ? audibleBeat.beat * audibleBeat.divisions + audibleBeat.subdivision : undefined;
    const tutorialUrl = 'tutorialUrl' in item ? item.tutorialUrl : undefined;
    const [title, hint] = metronomeExerciseText(language, exercise);

    return <View key={item.id} style={styles.exercise}>
      <Text accessibilityRole="header" style={styles.label}>{title}</Text>
      <RhythmPattern pattern={pattern} subdivision={item.subdivision} activeStep={activeStep} />
      {'nextPattern' in item && <Text style={styles.muted}>Am → Em → Am</Text>}
      <Text accessibilityLiveRegion="polite" style={styles.exerciseTempo}>{bpm} BPM</Text>
      <View style={styles.row}>
        {[-5, -1, 1, 5].map(delta => {
          const label = delta < 0 ? '−' + -delta : '+' + delta;
          return <Button key={delta} label={label} accessibilityLabel={t.speed + ' ' + label + ' BPM'}
            disabled={locked || (delta < 0 ? bpm <= minTempo : bpm >= maxTempo)}
            onPress={() => stepExerciseTempo(delta)} />;
        })}
      </View>
      <Button label={playing ? t.stop : t.start} selected={!playing} stopping={playing}
        disabled={locked || !available}
        onPress={() => {
          if (playing) void stop();
          else startPlayback(rhythmExerciseSettings(exercise, bpm), exercise);
        }} />
      <Text style={styles.muted}>{hint}</Text>
      {tutorialUrl && <MotionPressable accessibilityRole="link" style={styles.tutorialLink}
        onPress={() => {
          setTutorialError(undefined);
          void Linking.openURL(tutorialUrl).catch(() => setTutorialError(item.id));
        }}>
        <Text style={styles.tutorialLabel}>{t.tutorial}</Text>
      </MotionPressable>}
      {tutorialError === item.id && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.tutorialError}</Text>}
    </View>;
  }

  if (focusedExercise) {
    return <View style={styles.panel}>
      {error && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.error}</Text>}
      {!available && <Text style={styles.muted}>{t.unavailable}</Text>}
      {renderExercise()}
    </View>;
  }

  return <View style={styles.panel}>
    <View style={styles.tabs}>
      <Button tab label={t.regular} selected={tab === 'regular'} onPress={() => selectTab('regular')} />
      <Button tab label={t.practice} selected={tab === 'practice'} onPress={() => selectTab('practice')} />
      <Button tab label={metronomeTrackTranslations[language].tracks} selected={trackTab} onPress={() => selectTab('tracks')} />
    </View>
    {error && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.error}</Text>}
    <View style={[styles.content, !trackTab && styles.hidden]}>
      <MetronomeTrackPanel language={language} settings={settings} visible={trackTab} available={tracksAvailable}
        canPlay={tracksAvailable && ready && !busy && !playing} canStop={playing}
        activeTrack={runningTrack} position={beat.block >= 0 ? beat : undefined}
        onPlay={playTrack} onStop={() => void stop()} />
    </View>
    {tab === 'practice' && <View style={styles.content}>
      <Button label={`${t.choose} ${showExercises ? '▴' : '▾'}`} accessibilityLabel={t.choose}
        expanded={showExercises} onPress={() => setShowExercises(open => !open)} />
      {showExercises && <View style={styles.content}>
        {rhythmPresets.map((item, index) => 'strumming' in item ? null : <Button key={item.id}
          label={metronomeExerciseText(language, index)[0]} selected={index === exercise} onPress={() => selectExercise(index)} />)}
        <Text accessibilityRole="header" style={styles.label}>{t.strumming}</Text>
        {rhythmPresets.map((item, index) => 'strumming' in item ? <Button key={item.id}
          label={metronomeExerciseText(language, index)[0]} selected={index === exercise} onPress={() => selectExercise(index)} /> : null)}
      </View>}
      {!available && <Text style={styles.muted}>{t.unavailable}</Text>}
      {renderExercise()}
      <Text style={styles.muted}>{t.count}</Text>
    </View>}
    <View style={[styles.content, tab !== 'regular' && styles.hidden]}>
      <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.big}>{previewBpm ?? settings.bpm}<Text style={styles.bpmUnit}> BPM</Text></Text>
      <View style={styles.beatRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{Array.from({length:count},(_,i) => {
        const current = audibleBeat?.beat === i;
        const accented = current && (audibleBeat?.subdivision === 0 ? audibleBeat.sound === 2 : false);
        return <View key={i} style={styles.beatGroup}>
          <View style={[styles.beatCircle, current && (accented ? styles.accent : styles.selected)]}>
            <Text style={[styles.buttonText, current && (accented ? styles.accentText : styles.selectedText)]}>{displayMeter === '6/8' ? i * 3 + 1 : i + 1}</Text>
          </View>
          <View style={styles.dots}>{Array.from({length:displayDivisions},(_,j) =>
            <View key={j} style={[styles.dot, current && audibleBeat?.subdivision === j && styles.dotOn]}/>)}</View>
        </View>;
      })}</View>
      <TempoDial bpm={settings.bpm} preview={previewBpm} label={t.speed} hint={t.dialHint}
        disabled={tempoLocked} onPreview={setPreviewBpm} onCommit={commitTempo} onAdjustingChange={onDialAdjustingChange}
        transport={
          <MotionPressable accessibilityRole="button" accessibilityLabel={playing ? t.stop : t.start}
            accessibilityState={{ disabled: !available || transportLocked || adjusting }}
            disabled={!available || transportLocked || adjusting}
            onPress={() => { if (playing) void stop(); else startRegular(); }}
            style={({ pressed }) => [styles.transport, playing ? styles.stopButton : styles.selected,
              (!available || transportLocked || adjusting) && styles.disabled, pressed && styles.transportPressed]}>
            <View pointerEvents="none" style={playing ? styles.stopIcon : styles.playIcon} />
          </MotionPressable>
        } />
      <MetronomePresets language={language} settings={settings} canSave={ready && !busy && !adjusting}
        canPlay={available && !locked} canSetTempo={!locked}
        onSetTempo={commitTempo} onPlay={next => {
          if (pending.current || adjusting) return;
          apply(next);
        }} />
      {!available && <Text style={styles.muted}>{t.unavailable}</Text>}
      <Text style={styles.label}>{t.meter}</Text>
      {[meters.slice(0, 4), meters.slice(4)].map(group => <View key={group[0]} style={styles.row}>
        {group.map(meter => <Button key={meter} label={meter} selected={settings.meter === meter}
          disabled={locked} onPress={() => selectMeter(meter)} />)}
      </View>)}
      <Text style={styles.muted}>{t.meters[meters.indexOf(settings.meter)]}</Text>
      <Text style={styles.label}>{t.division}</Text>
      <View style={styles.row}>{divisions.map(n=><Button key={n} label={String(n)} selected={settings.subdivision===n} disabled={locked} onPress={()=>change({subdivision:n})}/>)}</View>
      <Text style={styles.muted}>{t.divisions[settings.subdivision-1]}</Text>
      <View style={[styles.row,{alignItems:'center'}]}><Text style={[styles.label,{flex:1}]}>{t.accent}</Text><ThemedSwitch accessibilityLabel={t.accent} value={beatSound(settings, 0) === 'strong'} disabled={locked}
        onValueChange={accent => change(withBeatSound(latestSettings.current, 0, accent ? 'strong' : 'normal'))}/></View>
      <MetronomeClicks language={language} settings={settings} disabled={locked} onChange={change} />
      <View style={styles.tempoActions}>
        <Button label="−1" accessibilityLabel={`${t.speed} −1 BPM`}
          disabled={tempoLocked || adjusting || settings.bpm <= minTempo} onPress={() => commitTempo(latestSettings.current.bpm - 1)} />
        <MotionPressable accessibilityRole="button" accessibilityLabel={t.tap} accessibilityHint={t.tapHint}
          accessibilityState={{ disabled: locked }} disabled={locked} onPress={tap}
          style={({ pressed }) => [styles.tapArea, pressed && styles.tapPressed, locked && styles.disabled]}>
          <Text style={styles.buttonText}>{t.tap}</Text>
        </MotionPressable>
        <Button label="+1" accessibilityLabel={`${t.speed} +1 BPM`}
          disabled={tempoLocked || adjusting || settings.bpm >= maxTempo} onPress={() => commitTempo(latestSettings.current.bpm + 1)} />
      </View>
    </View>
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  panel:{backgroundColor:palette.surface,borderColor:palette.border,borderWidth:StyleSheet.hairlineWidth,borderRadius:20,padding:16,gap:12},
  content:{gap:12},
  hidden:{display:'none'},
  tabs:{flexDirection:'row',flexWrap:'wrap',gap:6},
  tab:{flexBasis:'auto',paddingHorizontal:8},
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
  beatRow:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:4},
  beatGroup:{minWidth:34,alignItems:'center',gap:7},beatCircle:{width:34,height:34,borderRadius:17,backgroundColor:palette.tint,alignItems:'center',justifyContent:'center'},
  accent:{backgroundColor:palette.gold},dots:{flexDirection:'row',gap:4},dot:{width:7,height:7,borderRadius:4,backgroundColor:palette.secondary},dotOn:{backgroundColor:palette.warning,transform:[{scale:1.45}]},
  exercise:{backgroundColor:palette.tint,borderRadius:12,padding:10,gap:8},
  exerciseTempo:{color:palette.ink,fontSize:26,fontWeight:'800',textAlign:'center',fontVariant:['tabular-nums']},
  tutorialLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  tutorialLabel: { color: palette.accent, fontWeight: '700', textDecorationLine: 'underline' },
}));
