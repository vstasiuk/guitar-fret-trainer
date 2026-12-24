import { themedStyles, useTheme } from './theme';
import { useEffect, useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { Animated, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Language } from './music';
import { lightPalette, tunerBandColors } from './design';
import { PitchStabilizer, TuningProgress, TUNED_TOLERANCE_CENTS, tuningFor, tuningReading, tuningStatus, DEFAULT_A4, MIN_A4, MAX_A4, normalizeA4 } from './tuner';
import { tunerTranslations } from './tunerTranslations';
import { SettingsChevron } from './settingsUI';
import { useReducedSectionMotion } from './sectionMotion';
import { guitarRecorder as tuner, loadCalibration, requestGuitarPermission, saveCalibration } from './guitarRecording';

// Bundled samples are 880 ms at 440 Hz. Leave time for slower playback and loading.
const referencePlaybackMs = 1100;
const confirmationPlaybackMs = 350;
const isForeground = () => AppState.currentState === 'active';
const audio = requireOptionalNativeModule<{
  play(pitch: number): Promise<void>;
  playCalibrated?(pitch: number, a4: number): Promise<void>;
  playTuningConfirmation?(): Promise<void>;
  stop(): Promise<void>;
}>('GuitarAudio');

const AnimatedStringButton = Animated.createAnimatedComponent(Pressable);

function TunerStringTile({ number, name, frequency, selected, tuned, tunedLabel, onPress }: {
  number: number; name: string; frequency?: number; selected: boolean; tuned: boolean;
  tunedLabel: string; onPress: () => void;
}) {
  const styles = useStyles();
  const { mode } = useTheme();
  const reducedMotion = useReducedSectionMotion();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    scale.setValue(1);
    if (!tuned || reducedMotion) return;
    const motion = Animated.sequence([
      Animated.timing(scale, { toValue: 1.10, duration: 150, useNativeDriver: true, isInteraction: false }),
      Animated.delay(240),
      Animated.timing(scale, { toValue: 1, duration: 340, useNativeDriver: true, isInteraction: false }),
    ]);
    motion.start();
    return () => motion.stop();
  }, [reducedMotion, scale, tuned]);

  return <AnimatedStringButton accessibilityRole="button"
    accessibilityLabel={`${number} · ${name}${tuned ? ' · ' + tunedLabel : ''}`}
    accessibilityState={{ selected }} onPress={onPress}
    style={[styles.string, selected && styles.selected,
      tuned && [styles.confirmedString, { backgroundColor: tunerBandColors[mode].tuned }],
      { transform: [{ scale }] }]}>
    <Text accessible={false} style={[styles.stringStatus, tuned && styles.checkmark]}>{tuned ? '✓' : number}</Text>
    <Text style={[styles.label, tuned && styles.tunedLabel]}>{name}</Text>
    {frequency !== undefined && <Text style={[styles.stringFrequency, tuned && styles.tunedLabel]}>
      {frequency.toFixed(1)}
    </Text>}
  </AnimatedStringButton>;
}

export function TunerScreen({ language }: { language: Language }) {
  const styles = useStyles();
  const { mode, palette } = useTheme();
  const text = tunerTranslations[language];
  const [a4, setA4] = useState(DEFAULT_A4);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [calibrationReady, setCalibrationReady] = useState(false);
  const calibration = useRef(DEFAULT_A4);
  const trackWidth = useRef(0);
  const calibrationLoaded = useRef(false);
  const tuning = tuningFor(a4);
  const [selected, setSelected] = useState<number>();
  const [frequency, setFrequency] = useState(0);
  const [level, setLevel] = useState<number | null>(null);
  const lastFrame = useRef(0);
  const stabilizer = useRef(new PitchStabilizer());
  const progress = useRef(new TuningProgress());
  const [confirmed, setConfirmed] = useState<number[]>([]);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'denied'|'error'>();
  const generation = useRef(0);
  const mounted = useRef(false);
  const listening = useRef(false);
  const requesting = useRef(false);
  const starting = useRef(false);
  const wantsListening = useRef(true);
  const playingSound = useRef(false);
  const soundTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const reading = tuningReading(frequency, selected, a4);
  const target = reading?.target ?? tuning.find(s => s.number === selected);
  const stop = async (pause = false, keepReading = false) => {
    if (pause) wantsListening.current = false;
    generation.current++;
    if (soundTimer.current !== undefined) clearTimeout(soundTimer.current);
    soundTimer.current = undefined;
    playingSound.current = false;
    listening.current = false;
    stabilizer.current.reset();
    progress.current.resetCandidate();
    if (mounted.current) {
      setBusy(false);
      if (!keepReading) { setActive(false); setFrequency(0); setLevel(null); }
    }
    await Promise.all([tuner?.stop().catch(() => {}), audio?.stop().catch(() => {})]);
  };
  const start = async () => {
    if (!calibrationLoaded.current || !tuner || starting.current || listening.current || playingSound.current ||
        !mounted.current || !isForeground()) return;
    wantsListening.current = true;
    starting.current = true;
    const token = ++generation.current;
    const isCurrent = () => token === generation.current && mounted.current;
    setBusy(true); setError(undefined);
    try {
      await audio?.stop();
      if (!isCurrent() || !isForeground()) return;
      requesting.current = true;
      const allowed = await requestGuitarPermission();
      requesting.current = false;
      if (!allowed) {
        if (mounted.current && wantsListening.current) {
          wantsListening.current = false;
          setError('denied');
        }
        return;
      }
      if (!isCurrent()) return;
      if (!isForeground()) return;
      lastFrame.current = Date.now();
      stabilizer.current.reset();
      progress.current.resetCandidate();
      await tuner.setTarget(tuningFor(calibration.current).find(s => s.number === selectedRef.current)?.frequency ?? 0);
      if (!isCurrent() || !isForeground()) return;
      listening.current = true;
      await tuner.start();
      // If a stop was requested during native startup, it was queued after start.
      // Do not issue a second stop that could interrupt a newer screen instance.
      if (isCurrent() && listening.current) setActive(true);
    } catch {
      if (isCurrent()) {
        void stop(true);
        setError('error');
      }
    } finally {
      requesting.current = false;
      starting.current = false;
      if (isCurrent()) setBusy(false);
      else if (mounted.current && wantsListening.current && isForeground()) {
        void start();
      }
    }
  };
  useEffect(() => {
    mounted.current = true;
    const subscription = tuner?.addListener('onPitch', ({ frequency, level, failed }) => {
      if (!listening.current) return;
      if (failed) { void stop(true); setError('error'); return; }
      lastFrame.current = Date.now();
      const stabilized = stabilizer.current.push(frequency);
      setFrequency(stabilized);
      const updated = progress.current.push(frequency, stabilized, selectedRef.current, lastFrame.current, calibration.current);
      if (updated) {
        setConfirmed(updated);
        if (audio?.playTuningConfirmation) {
          void playWithoutListening(() => audio.playTuningConfirmation?.(), confirmationPlaybackMs, true);
        }
      }
      setLevel(typeof level === 'number' && Number.isFinite(level) ? Math.max(0, level) : null);
    });
    const lifecycle = AppState.addEventListener('change', state => {
      if (state === 'active') {
        if (wantsListening.current) void start();
      } else if (state === 'background' || !requesting.current) {
        void stop();
      }
    });
    const watchdog = setInterval(() => {
      if (listening.current && Date.now() - lastFrame.current > 2500) {
        void stop(true);
        setError('error');
      }
    }, 500);
    void loadCalibration().then(value => {
      if (!mounted.current) return;
      calibration.current = value;
      setA4(value);
    }).catch(() => {}).finally(() => {
      if (!mounted.current) return;
      calibrationLoaded.current = true;
      setCalibrationReady(true);
      if (wantsListening.current) void start();
    });
    return () => {
      clearInterval(watchdog);
      mounted.current = false;
      subscription?.remove(); lifecycle.remove(); void stop();
    };
  }, []);
  useEffect(() => {
    stabilizer.current.reset();
    progress.current.resetCandidate();
    setFrequency(0);
    void tuner?.setTarget(tuningFor(calibration.current).find(s => s.number === selected)?.frequency ?? 0).catch(() => {});
  }, [selected, a4]);
  const playWithoutListening = async (play: () => Promise<void> | undefined, delay: number, keepReading = false) => {
    if (playingSound.current || !mounted.current || !isForeground()) return;
    // iOS records in measurement mode. Pause for the cue so the sound cannot feed pitch detection.
    const stopped = stop(false, keepReading);
    const token = generation.current;
    const isCurrent = () => token === generation.current && mounted.current && isForeground();
    const finish = () => {
      if (!isCurrent()) return;
      soundTimer.current = undefined;
      playingSound.current = false;
      setBusy(false);
      if (wantsListening.current) void start();
    };
    playingSound.current = true;
    setBusy(true);
    await stopped;
    if (!isCurrent()) return;
    try {
      const playback = play();
      if (!playback) { finish(); return; }
      await playback;
      if (isCurrent()) soundTimer.current = setTimeout(finish, delay);
    } catch { finish(); }
  };
  const reference = () => {
    if (!target || !audio) return;
    void playWithoutListening(() => {
      if (calibration.current !== a4) return;
      return a4 === DEFAULT_A4 ? audio.play(target.openPitch) : audio.playCalibrated?.(target.openPitch, a4);
    }, referencePlaybackMs);
  };
  const changeCalibration = (next: number) => {
    const value = normalizeA4(next);
    if (!calibrationLoaded.current || value === calibration.current) return;
    calibration.current = value;
    stabilizer.current.reset();
    progress.current.reset();
    setConfirmed([]);
    setFrequency(0);
    setA4(value);
    void audio?.stop().catch(() => {});
    void saveCalibration(value).catch(() => {});
  };
  const adjustSlider = (x: number) => {
    if (trackWidth.current > 0) changeCalibration(MIN_A4 + x / trackWidth.current * (MAX_A4 - MIN_A4));
  };
  const referenceAvailable = !!audio && (a4 === DEFAULT_A4 || !!audio.playCalibrated);
  const offset = Math.max(-50, Math.min(50, reading?.cents ?? 0));
  const status = tuningStatus(reading);
  const accent = reading?.tuned ? palette.success : palette.warning;
  const statusColor = status === 'high' ? palette.error : reading ? accent : palette.accent;
  const bandColor = status === 'waiting' ? palette.surface : tunerBandColors[mode][status];
  const bandBorder = status === 'waiting' ? palette.border : statusColor;
  const signalHint = level === null ? 'connecting' : reading ? 'signalFound' : level < 0.0005 ? 'quiet' : 'noPitch';
  const microphoneIssue = !tuner ? 'unavailable' : error;
  const hint = microphoneIssue ?? (active ? signalHint : undefined);
  const needsAttention = hint === 'quiet' || hint === 'noPitch';
  const hintColor = microphoneIssue ? palette.error
    : needsAttention ? palette.warning
    : hint === 'signalFound' ? palette.success
    : palette.accent;
  const db = level === null ? -80 : Math.max(-80, 20 * Math.log10(Math.max(level, 0.0001)));
  const meter = Math.max(0, Math.min(100, (db + 80) * 100 / 80));
  return <View style={styles.panel}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded: calibrationOpen}} onPress={() => setCalibrationOpen(v => !v)} style={styles.calibrationHeader}><Text style={styles.muted}>{text.standard} · A4 = {a4} Hz</Text><SettingsChevron expanded={calibrationOpen} /></Pressable>
    {calibrationOpen && <View style={styles.calibration}>
      <Text style={styles.muted}>{text.calibration}</Text>
      <View style={styles.calibrationHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel={text.decrease} disabled={!calibrationReady || a4 <= MIN_A4} onPress={() => changeCalibration(a4 - 1)} style={[styles.step, a4 <= MIN_A4 && styles.disabled]}><Text style={[styles.label, styles.actionLabel]}>−</Text></Pressable>
        <Text style={styles.calibrationValue}>{a4} Hz</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={text.increase} disabled={!calibrationReady || a4 >= MAX_A4} onPress={() => changeCalibration(a4 + 1)} style={[styles.step, a4 >= MAX_A4 && styles.disabled]}><Text style={[styles.label, styles.actionLabel]}>+</Text></Pressable>
      </View>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={text.calibration} accessibilityValue={{min: MIN_A4, max: MAX_A4, now: a4, text: a4 + ' Hz'}} accessibilityActions={[{name:'increment'}, {name:'decrement'}]} onAccessibilityAction={e => changeCalibration(a4 + (e.nativeEvent.actionName === 'increment' ? 1 : -1))} onLayout={e => { trackWidth.current = e.nativeEvent.layout.width; }} onStartShouldSetResponder={() => calibrationReady} onMoveShouldSetResponder={() => calibrationReady} onResponderGrant={e => adjustSlider(e.nativeEvent.locationX)} onResponderMove={e => adjustSlider(e.nativeEvent.locationX)} style={styles.sliderTouch}>
        <View pointerEvents="none" style={styles.sliderTrack}><View style={[styles.sliderFill, {width: `${(a4 - MIN_A4) / (MAX_A4 - MIN_A4) * 100}%`}]}/><View style={[styles.sliderThumb, {left: `${(a4 - MIN_A4) / (MAX_A4 - MIN_A4) * 100}%`}]}/></View>
      </View>
      <View style={styles.calibrationHeader}>{[MIN_A4, DEFAULT_A4, MAX_A4].map(v => <Text key={v} style={styles.muted}>{v}</Text>)}</View>
      <Pressable accessibilityRole="button" disabled={!calibrationReady || a4 === DEFAULT_A4} onPress={() => changeCalibration(DEFAULT_A4)} style={[styles.step, a4 === DEFAULT_A4 && styles.disabled]}><Text style={[styles.label, styles.actionLabel]}>{text.resetCalibration}</Text></Pressable>
    </View>}
    <View style={styles.row}>
      {[true,false].map(auto => <Pressable key={String(auto)} accessibilityRole="button" accessibilityState={{selected: auto === (selected === undefined)}} onPress={() => setSelected(auto ? undefined : target?.number ?? 6)} style={[styles.choice, auto === (selected === undefined) && styles.selected]}><Text style={styles.label}>{auto ? text.auto : text.manual}</Text></Pressable>)}
    </View>
    <Text style={[styles.note, reading?.tuned && {color: accent}]}>{target ? target.name + target.octave : '—'}</Text>
    <Text style={styles.muted}>{reading ? frequency.toFixed(2) + ' Hz' : target ? target.frequency.toFixed(2) + ' Hz' : '— Hz'}</Text>
    <View style={styles.scale}>
      <View style={[styles.centerBand, {backgroundColor: bandColor, borderColor: bandBorder}]}/>
      {Array.from({length: 11}, (_, i) => <View key={i} style={[styles.tick, {left: `${i * 10}%`, height: i % 5 === 0 ? 20 : 10}]}/>)}
      {reading && <View style={[styles.needle, {left: `${offset + 50}%`, backgroundColor: reading.tuned ? lightPalette.ink : accent}]}/>}
    </View>
    <View style={styles.scaleLabels}>{['−50','−25','0','+25','+50'].map(n => <Text key={n} style={styles.muted}>{n}</Text>)}</View>
    <Text style={[styles.status, {color: statusColor}]}>
      {reading ? `${reading.cents > 0 ? '+' : ''}${reading.cents.toFixed(0)} ¢ · ${text[status]}` : text.waiting}
    </Text>
    <View style={styles.progressRow}>
      <Text accessibilityLiveRegion="polite" style={[styles.muted, styles.progressText,
        confirmed.length === tuning.length && styles.confirmedText]}>
        {confirmed.length === tuning.length ? text.allTuned : text.tunedProgress + ` ${confirmed.length}/${tuning.length}`}
      </Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !confirmed.length }} disabled={!confirmed.length}
        onPress={() => { progress.current.reset(); setConfirmed([]); }}
        style={({ pressed }) => [styles.reset, (pressed || !confirmed.length) && styles.disabled]}>
        <Text style={styles.resetLabel}>{text.resetProgress}</Text>
      </Pressable>
    </View>
    <View style={styles.row}>{tuning.map(s => <TunerStringTile key={s.number}
      number={s.number} name={s.name + s.octave} frequency={calibrationOpen ? s.frequency : undefined}
      selected={target?.number === s.number} tuned={confirmed.includes(s.number)} tunedLabel={text.tuned}
      onPress={() => setSelected(s.number)} />)}</View>
    <Pressable disabled={!target || !referenceAvailable || busy} accessibilityRole="button" onPress={reference} style={[styles.choice, (!target || !referenceAvailable || busy) && {opacity: 0.5}]}><Text style={styles.label}>{text.reference}</Text></Pressable>
    {active && <View style={{gap: 6}}>
      <Text style={styles.muted}>{text.signal} · {level === null ? '—' : `${Math.round(db)} dBFS`}</Text>
      <View style={styles.meter}><View style={[styles.meterFill, {width: `${meter}%`}]}/></View>
    </View>}
    {hint && (
      <View style={[styles.hintPanel, {borderColor: hintColor}, needsAttention && styles.warningHintPanel]}>
        <Text accessibilityLiveRegion="polite" style={[styles.hintText, {color: hintColor}]}>
          {text[hint]}
        </Text>
      </View>
    )}
    {error && tuner && <Pressable disabled={busy} accessibilityRole="button" accessibilityState={{ disabled: busy }}
      onPress={() => void start()} style={[styles.action, busy && styles.disabled]}>
      <Text style={[styles.label, styles.actionLabel]}>{text.retry}</Text>
    </Pressable>}
  </View>;
}
const useStyles = themedStyles(palette => StyleSheet.create({
  calibrationHeader: {flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:8},
  calibration:{backgroundColor:palette.tint, borderRadius:12, padding:12, gap:8},
  calibrationValue:{color:palette.ink, fontSize:26, fontWeight:'700', fontVariant:['tabular-nums']},
  step:{minHeight:44,minWidth:44,backgroundColor:palette.accent,padding:8,borderRadius:10,justifyContent:'center',alignItems:'center'},
  disabled:{opacity:0.45},
  sliderTouch:{height:40,justifyContent:'center',marginHorizontal:10},
  sliderTrack:{height:6,borderRadius:3,backgroundColor:palette.surface},
  sliderFill:{height:6,borderRadius:3,backgroundColor:palette.success},
  sliderThumb:{position:'absolute',top:-7,width:20,height:20,borderRadius:10,marginLeft:-10,backgroundColor:palette.ink},
  stringFrequency:{color:palette.secondary,fontSize:10},
  meter: {height: 9, borderRadius: 5, backgroundColor: palette.tint, overflow: "hidden"},
  meterFill: {height: 9, backgroundColor: palette.success},
  panel: {backgroundColor:palette.surface, borderColor:palette.border, borderWidth:StyleSheet.hairlineWidth, borderRadius:20, padding:16, gap:14},
  row:{flexDirection:'row',gap:6}, choice:{flexGrow:1, flexBasis:0, minHeight:48, padding:8, borderRadius:12, backgroundColor:palette.tint, alignItems:'center',justifyContent:'center'},
  selected:{borderWidth:1,borderColor:palette.accent}, actionLabel:{color:palette.onAccent}, label:{color:palette.ink,fontSize:16,fontWeight:'700',textAlign:'center'},
  muted:{color:palette.secondary,fontSize:13,textAlign:'center'}, note:{color:palette.ink,fontWeight:'800',fontSize:64,textAlign:'center'},
  scale:{height:48,marginHorizontal:8,backgroundColor:palette.tint,borderRadius:8}, centerBand:{position:'absolute',left:`${50 - TUNED_TOLERANCE_CENTS}%`,width:`${2 * TUNED_TOLERANCE_CENTS}%`,height:'100%',borderLeftWidth:1,borderRightWidth:1},
  tick:{position:'absolute',bottom:0,width:1,backgroundColor:palette.secondary}, needle:{position:'absolute',height:48,width:4,borderRadius:2,marginLeft:-2},
  scaleLabels:{flexDirection:'row',justifyContent:'space-between'}, status:{fontSize:22,fontWeight:'700',textAlign:'center',minHeight:48},
  hintPanel:{paddingVertical:10,paddingHorizontal:12,borderRadius:12,borderWidth:1},
  warningHintPanel:{backgroundColor:palette.warningSurface},
  hintText:{fontSize:18,fontWeight:'700',textAlign:'center'},
  progressRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},
  reset:{minHeight:44,justifyContent:'center',paddingHorizontal:12,paddingVertical:6,borderRadius:10,
    borderWidth:1,borderColor:palette.accent,backgroundColor:palette.tint,maxWidth:'50%'},
  resetLabel:{color:palette.accent,fontSize:15,fontWeight:'700',textAlign:'center'},
  progressText:{flex:1,textAlign:'left',fontSize:16},
  confirmedText:{color:palette.success,fontWeight:"700"},
  confirmedString:{borderColor:palette.success,borderWidth:2},
  string:{flex:1,minHeight:60,paddingVertical:4,alignItems:'center',justifyContent:'center',
    backgroundColor:palette.tint,borderRadius:10},
  stringStatus:{color:palette.secondary,fontSize:13,minHeight:25,textAlign:'center'},
  checkmark:{color:lightPalette.ink,fontSize:22,fontWeight:'800'},
  tunedLabel:{color:lightPalette.ink},
  action:{minHeight:52,backgroundColor:palette.accent,borderRadius:12,alignItems:'center',justifyContent:'center',padding:10}
}));
