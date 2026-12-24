import { themedStyles } from './theme';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Language } from './music';
import { beatSound, beatsInBar, withBeatSound, exerciseSettings, initialMetronome, maxTapInterval, maxTempo, meters, minTapInterval, minTempo, normalizeMetronome, rhythmPresets, tappedTempo, tempo } from './metronome';
import type { MetronomeSettings, StrummingExerciseId, Subdivision } from './metronome';
import { ThemedSwitch } from './settingsUI';
import { MetronomePresets } from './MetronomePresets';
import { metronomeExerciseText, metronomeTranslations } from './metronomeTranslations';
import { useMetronomePlayback } from './useMetronomePlayback';
import { TempoDial } from './TempoDial';
import { MetronomeClicks } from './MetronomeClicks';
import { MetronomeTrackPanel } from './MetronomeTrackPanel';
import { metronomeTrackTranslations } from './metronomeTrackTranslations';
import type { MetronomeTrack } from './metronomeTracks';

const key = 'metronome-settings.v1';
const ignoreDialAdjustment = () => {};

function Button({ label, accessibilityLabel, selected, disabled, stopping, tab, onPress }: {label: string; accessibilityLabel?: string; selected?: boolean; disabled?: boolean; stopping?: boolean; tab?: boolean; onPress(): void}) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{selected, disabled}} disabled={disabled} onPress={onPress}
    style={[styles.button, tab && styles.tab, selected && styles.selected, stopping && styles.stopButton, disabled && styles.disabled]}><Text style={[styles.buttonText, selected && styles.selectedText, stopping && styles.stopText]}>{label}</Text></Pressable>;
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
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<'regular' | 'practice' | 'tracks'>('regular');
  const [track, setTrack] = useState<MetronomeTrack>();
  const trackTab = tab === 'tracks';
  const [exercise, setExercise] = useState<number>();
  const [tutorialError, setTutorialError] = useState<string>();
  const [exerciseTempos, setExerciseTempos] = useState<Record<number, number>>({});
  const { available, tracksAvailable, playing, busy, error, beat, active, pending, start: startPlayback, startTrack, update, stop } = useMetronomePlayback();
  const taps = useRef<number[]>([]);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (mounted && raw) saveSettings(normalizeMetronome(JSON.parse(raw)));
    }).catch(() => {}).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (ready && !focusedExercise) void AsyncStorage.setItem(key, JSON.stringify(settings)).catch(() => {});
  }, [settings, ready, focusedExercise]);

  useEffect(() => {
    if (playing) {
      const bpm = previewBpm ?? settings.bpm;
      const onBeat = bpm === settings.bpm && settings === presetSettings.current;
      update({ ...settings, bpm }, exercise, onBeat);
    }
  }, [exercise, playing, previewBpm, settings, update]);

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
    setExercise(undefined);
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

  function setExerciseTempo(index: number, value: number) {
    if (tempoLocked || pending.current) return;
    const bpm = tempo(value);
    setExerciseTempos(old => ({ ...old, [index]: bpm }));
    if (exercise === index && bpm !== latestSettings.current.bpm) {
      saveSettings(exerciseSettings(latestSettings.current, index, bpm));
    }
  }

  function apply(next: MetronomeSettings, index?: number) {
    if (locked || pending.current || !available) return;
    presetSettings.current = next;
    saveSettings(next);
    setExercise(index);
    if (!active.current) {
      setTrack(undefined);
      startPlayback(next, index);
    }
  }

  function commitTempo(value: number) {
    if (tempoLocked || pending.current) return;
    const bpm = tempo(value);
    if (bpm === latestSettings.current.bpm) return;
    if (exercise !== undefined) setExerciseTempo(exercise, bpm);
    else saveSettings({ ...latestSettings.current, bpm });
  }

  const audibleBeat = playing && beat.beat >= 0 ? beat : undefined;
  const trackBpm = runningTrack ? audibleBeat?.bpm ?? runningTrack.blocks[0].settings.bpm : undefined;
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
    startPlayback(latestSettings.current, exercise);
  }

  function renderExercise(item: typeof rhythmPresets[number], index: number) {
    const bpm = exerciseTempos[index] ?? item.bpm;
    const isPlaying = exercise === index && playing;
    const audible = audibleBeat?.exercise === index;
    const nextBar = audible && 'nextPattern' in item && audibleBeat.bar % 2 === 1;
    const pattern: readonly string[] = nextBar ? item.nextPattern : item.pattern;
    const perRow = item.subdivision === 4 ? 8 : pattern.length;
    const rows = Array.from({ length: pattern.length / perRow },
      (_, row) => pattern.slice(row * perRow, (row + 1) * perRow));
    const tutorialUrl = 'tutorialUrl' in item ? item.tutorialUrl : undefined;
    const [title, hint] = metronomeExerciseText(language, index);

    return <View key={item.id} style={styles.exercise}>
      <Text accessibilityRole="header" style={styles.label}>{title} · {bpm} BPM</Text>
      <Text style={styles.muted}>{hint}</Text>
      <View style={styles.row}>
        {[-5, -1, 1, 5].map(delta => {
          const label = delta < 0 ? '−' + -delta : '+' + delta;
          return <Button key={delta} label={label} accessibilityLabel={t.speed + ' ' + label + ' BPM'}
            disabled={locked || (delta < 0 ? bpm <= minTempo : bpm >= maxTempo)}
            onPress={() => setExerciseTempo(index, bpm + delta)} />;
        })}
      </View>
      {rows.map((strokes, row) => <View key={row} style={styles.row}>{strokes.map((stroke, column) => {
        const step = row * perRow + column;
        const division = step % item.subdivision;
        const current = audible && audibleBeat.beat * audibleBeat.divisions + audibleBeat.subdivision === step;
        const count = division === 0 ? Math.floor(step / item.subdivision) + 1
          : item.subdivision === 4 ? ['','e','+','a'][division] : '+';
        return <View key={step} style={[styles.stroke, current && styles.selected]}>
          <Text style={[styles.muted, current && styles.selectedText]}>{count}</Text>
          <Text style={[styles.buttonText, current && styles.selectedText]}>{stroke}</Text>
        </View>;
      })}</View>)}
      {'nextPattern' in item && <Text style={styles.muted}>Am → Em → Am</Text>}
      <Button label={isPlaying ? t.stop : focusedExercise ? t.start : t.apply}
        selected={exercise === index} stopping={isPlaying} disabled={locked || !available}
        onPress={() => {
          if (isPlaying) void stop();
          else {
            const base = focusedExercise ? initialMetronome : latestSettings.current;
            apply(exerciseSettings(base, index, bpm), index);
          }
        }} />
      {tutorialUrl && <Pressable accessibilityRole="link" style={styles.tutorialLink}
        onPress={() => {
          setTutorialError(undefined);
          void Linking.openURL(tutorialUrl).catch(() => setTutorialError(item.id));
        }}>
        <Text style={styles.tutorialLabel}>{t.tutorial}</Text>
      </Pressable>}
      {tutorialError === item.id && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.tutorialError}</Text>}
    </View>;
  }

  if (focusedExercise) {
    const index = rhythmPresets.findIndex(item => item.id === focusedExercise);
    return <View style={styles.panel}>
      {error && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.error}</Text>}
      {!available && <Text style={styles.muted}>{t.unavailable}</Text>}
      {renderExercise(rhythmPresets[index], index)}
    </View>;
  }

  return <View style={styles.panel}>
    <View style={styles.tabs}>
      <Button tab label={t.regular} selected={tab === 'regular'} onPress={() => setTab('regular')} />
      <Button tab label={t.practice} selected={tab === 'practice'} onPress={() => setTab('practice')} />
      <Button tab label={metronomeTrackTranslations[language].tracks} selected={trackTab} onPress={() => setTab('tracks')} />
    </View>
    {error && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.error}</Text>}
    <View style={[styles.content, !trackTab && styles.hidden]}>
      <MetronomeTrackPanel language={language} settings={settings} visible={trackTab} available={tracksAvailable}
        canPlay={tracksAvailable && ready && !busy && !playing} canStop={playing}
        activeTrack={runningTrack} position={beat.block >= 0 ? beat : undefined}
        onPlay={playTrack} onStop={() => void stop()} />
    </View>
    <View style={[styles.content, trackTab && styles.hidden]}>
      <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.big}>{trackBpm ?? previewBpm ?? settings.bpm}<Text style={styles.bpmUnit}> BPM</Text></Text>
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
      <TempoDial bpm={trackBpm ?? settings.bpm} preview={previewBpm} label={t.speed} hint={t.dialHint}
        disabled={tempoLocked} onPreview={setPreviewBpm} onCommit={commitTempo} onAdjustingChange={onDialAdjustingChange}
        transport={
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? t.stop : t.start}
            accessibilityState={{ disabled: !available || transportLocked || adjusting }}
            disabled={!available || transportLocked || adjusting}
            onPress={() => { if (playing) void stop(); else startRegular(); }}
            style={({ pressed }) => [styles.transport, playing ? styles.stopButton : styles.selected,
              (!available || transportLocked || adjusting) && styles.disabled, pressed && styles.transportPressed]}>
            <View pointerEvents="none" style={playing ? styles.stopIcon : styles.playIcon} />
          </Pressable>
        } />
      <MetronomePresets language={language} settings={settings} canSave={ready && !busy && !adjusting}
        canPlay={available && !locked} canSetTempo={!locked}
        onSetTempo={commitTempo} onPlay={next => {
          if (pending.current || adjusting) return;
          setTab('regular');
          apply(next);
        }} />
      {!available && <Text style={styles.muted}>{t.unavailable}</Text>}
      <Text style={styles.label}>{t.meter}</Text>
      <View style={styles.row}>{meters.map(meter=><Button key={meter} label={meter} selected={settings.meter===meter} disabled={locked} onPress={() => selectMeter(meter)}/>)}</View>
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
        <Pressable accessibilityRole="button" accessibilityLabel={t.tap} accessibilityHint={t.tapHint}
          accessibilityState={{ disabled: locked }} disabled={locked} onPress={tap}
          style={({ pressed }) => [styles.tapArea, pressed && styles.tapPressed, locked && styles.disabled]}>
          <Text style={styles.buttonText}>{t.tap}</Text>
        </Pressable>
        <Button label="+1" accessibilityLabel={`${t.speed} +1 BPM`}
          disabled={tempoLocked || adjusting || settings.bpm >= maxTempo} onPress={() => commitTempo(latestSettings.current.bpm + 1)} />
      </View>
      {tab === 'practice' && <>
        <Text style={styles.label}>{t.choose}</Text>
        {rhythmPresets.map((item, index) => 'strumming' in item ? null : renderExercise(item, index))}
        <Text accessibilityRole="header" style={styles.label}>{t.strumming}</Text>
        {rhythmPresets.map((item, index) => 'strumming' in item ? renderExercise(item, index) : null)}
        <Text style={styles.muted}>{t.count}</Text>
      </>}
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
  beatRow:{flexDirection:'row',alignSelf:'center',gap:12},
  beatGroup:{minWidth:34,alignItems:'center',gap:7},beatCircle:{width:34,height:34,borderRadius:17,backgroundColor:palette.tint,alignItems:'center',justifyContent:'center'},
  accent:{backgroundColor:palette.gold},dots:{flexDirection:'row',gap:4},dot:{width:7,height:7,borderRadius:4,backgroundColor:palette.secondary},dotOn:{backgroundColor:palette.warning,transform:[{scale:1.45}]},
  exercise:{backgroundColor:palette.tint,borderRadius:12,padding:10,gap:8},stroke:{flex:1,alignItems:'center',borderRadius:7,paddingVertical:5},
  tutorialLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  tutorialLabel: { color: palette.accent, fontWeight: '700', textDecorationLine: 'underline' },
}));
