import type { NamedChord } from './fifths';
import { learningPathText } from './learningPathTranslations';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';
import { MotionPressable } from './MotionPressable';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChordDiagram } from './ChordDiagram';
import { chordName, getCatalog, popular, searchChords } from './chords';
import type { Chord } from './chords';
import { chordPracticeBeats, chordPracticeRhythm, chordPracticeTurn, initialChordPractice, maxPracticeChords,
  minPracticeChords, movePracticeChord, normalizeChordPractice } from './chordPractice';
import type { ChordPracticeSettings } from './chordPractice';
import { chordPracticeTranslations } from './chordPracticeTranslations';
import { chordTranslations } from './chordTranslations';
import { maxTempo, minTempo, rhythmPresets, tempo } from './metronome';
import { metronomeExerciseText, metronomeTranslations } from './metronomeTranslations';
import { RhythmPattern } from './RhythmPattern';
import type { StrummingExerciseId } from './metronome';
import type { Settings } from './music';
import { radius, space, type } from './design';
import { themedStyles, useTheme } from './theme';
import { useMetronomePlayback } from './useMetronomePlayback';
import { translations } from './translations';
import { progressKeys } from './progressStorageKeys';
import { queueProgressOperation, waitForProgressWrites } from './progressStorageQueue';

const storageKey = progressKeys.chordPractice;

function Action({ label, accessibilityLabel, disabled, primary, selected, expanded, onPress }: {
  label: string; accessibilityLabel?: string; disabled?: boolean; primary?: boolean;
  selected?: boolean; expanded?: boolean; onPress: () => void;
}) {
  const styles = useStyles();
  return <MotionPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
    accessibilityState={{ disabled, selected, expanded }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, (primary || selected) && styles.primary, (disabled || pressed) && styles.dim]}>
    <Text style={[styles.actionText, (primary || selected) && styles.primaryText]}>{label}</Text>
  </MotionPressable>;
}

export function ChordPracticeScreen({ settings, sequence }: { settings: Settings; sequence?: readonly NamedChord[] }) {
  const styles = useStyles();
  const { palette, mode } = useTheme();
  const t = chordPracticeTranslations[settings.language];
  const chordText = chordTranslations[settings.language];
  const metronome = metronomeTranslations[settings.language];
  const catalog = useMemo(() => new Map(getCatalog().filter(chord => chord.shapes.length > 0)
    .map(chord => [chord.id, chord])), []);
  const [draft, setDraft] = useState(() => sequence
    ? { ...initialChordPractice, chordIds: sequence.map(({ id }) => id) } : initialChordPractice);
  const [query, setQuery] = useState('');
  const [showStrumming, setShowStrumming] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const currentDraft = useRef(draft);
  const mounted = useRef(false);
  const playback = useMetronomePlayback();

  useEffect(() => {
    let active = true;
    mounted.current = true;
    void waitForProgressWrites().then(() => AsyncStorage.getItem(storageKey)).then(raw => {
      if (!active || !raw) return;
      const saved = normalizeChordPractice(JSON.parse(raw));
      const restored = sequence ? { ...saved, chordIds: sequence.map(({ id }) => id) } : saved;
      currentDraft.current = restored;
      setDraft(restored);
    }).catch(() => { if (active) setStorageError(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; mounted.current = false; };
  }, [sequence]);

  function edit(update: (previous: ChordPracticeSettings) => ChordPracticeSettings) {
    if (!ready || playback.active.current || playback.pending.current) return;
    const next = update(currentDraft.current);
    if (next === currentDraft.current) return;
    currentDraft.current = next;
    setDraft(next);
    setStorageError(false);
    if (sequence) return;
    const write = queueProgressOperation(() => AsyncStorage.setItem(storageKey, JSON.stringify(next)));
    void write.catch(() => { if (mounted.current && currentDraft.current === next) setStorageError(true); });
  }

  function name(chord: Chord) {
    return sequence?.find(({ id }) => id === chord.id)?.label ?? chordName(chord, settings.notation === 'flat').replace('#', '♯').replace(/b/g, '♭');
  }

  const chords = draft.chordIds.flatMap(id => {
    const chord = catalog.get(id);
    return chord ? [chord] : [];
  });
  const turn = playback.playing ? chordPracticeTurn(chords, playback.beat.bar) : undefined;
  const { exercise } = chordPracticeRhythm(draft);
  const rhythm = exercise === undefined ? undefined : rhythmPresets[exercise];
  const rhythmLabel = exercise === undefined ? t.metronomeOnly : metronomeExerciseText(settings.language, exercise)[0];
  const { beat, subdivision, divisions } = playback.beat;
  const activeStep = beat >= 0 ? beat * divisions + subdivision : undefined;
  if (turn) return <View style={styles.card}>
    <View style={styles.now} accessibilityLiveRegion="polite">
      <View style={styles.chordHeader}>
        <Text style={styles.secondary}>{t.current}</Text>
        <Text style={styles.current}>{name(turn.current)}</Text>
      </View>
      <View style={styles.chordHeader}>
        <Text style={styles.secondary}>{t.next}</Text>
        <Text style={styles.next}>{name(turn.next)}</Text>
      </View>
    </View>
    <ChordDiagram shape={turn.current.shapes[0]} fretLabel={chordText.fret} />
    {rhythm ? <>
      <Text accessibilityRole="header" style={styles.heading}>{rhythmLabel}</Text>
      <RhythmPattern pattern={rhythm.pattern} subdivision={rhythm.subdivision} activeStep={activeStep} />
    </> : <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.beats}>
      {Array.from({ length: chordPracticeBeats }, (_, index) => <View key={index}
        style={[styles.beat, playback.beat.beat === index && styles.primary]}>
        <Text style={[styles.actionText, playback.beat.beat === index && styles.primaryText]}>{index + 1}</Text>
      </View>)}
    </View>}
    <Action label={metronome.stop} primary onPress={() => void playback.stop()} />
  </View>;

  const editing = ready && !playback.busy;
  const full = chords.length >= maxPracticeChords;
  const candidates = full ? [] : query.trim() ? searchChords(query).filter(chord => catalog.has(chord.id)).slice(0, 18)
    : popular.flatMap(id => { const chord = catalog.get(id); return chord ? [chord] : []; }).slice(0, 8);
  function chooseStrum(strum?: StrummingExerciseId) {
    edit(previous => previous.strum === strum ? previous : { ...previous, strum });
    setShowStrumming(false);
  }

  return <>
    <View style={styles.card}>
      <Text style={styles.secondary}>{rhythm ? t.strumHint : t.hint}</Text>
      <Text style={styles.secondary}>{learningPathText[settings.language].chordGoal}</Text>
      <View style={styles.tempoRow}>
        <Action label="−5" accessibilityLabel={`${metronome.speed} −5 BPM`} disabled={!editing || draft.bpm <= minTempo}
          onPress={() => edit(previous => ({ ...previous, bpm: tempo(previous.bpm - 5) }))} />
        <Text accessibilityLiveRegion="polite" style={styles.tempo}>{draft.bpm} BPM</Text>
        <Action label="+5" accessibilityLabel={`${metronome.speed} +5 BPM`} disabled={!editing || draft.bpm >= maxTempo}
          onPress={() => edit(previous => ({ ...previous, bpm: tempo(previous.bpm + 5) }))} />
      </View>
      <Text accessibilityRole="header" style={styles.heading}>{metronome.strumming}</Text>
      <Action label={`${rhythmLabel} ${showStrumming ? '▴' : '▾'}`} accessibilityLabel={`${metronome.strumming}, ${rhythmLabel}`}
        expanded={showStrumming} disabled={!editing} onPress={() => setShowStrumming(open => !open)} />
      {showStrumming && <>
        <Action label={t.metronomeOnly} selected={!rhythm} disabled={!editing} onPress={() => chooseStrum()} />
        {rhythmPresets.map((preset, index) => 'strumming' in preset && <Action key={preset.id}
          label={metronomeExerciseText(settings.language, index)[0]} selected={preset.id === draft.strum}
          disabled={!editing} onPress={() => chooseStrum(preset.id)} />)}
      </>}
      <Action label={metronome.start} primary disabled={!editing || !playback.available || chords.length < minPracticeChords}
        onPress={() => {
          if (currentDraft.current.chordIds.length < minPracticeChords) return;
          Keyboard.dismiss();
          const rhythm = chordPracticeRhythm(currentDraft.current);
          playback.start(rhythm.settings, rhythm.exercise);
        }} />
      {chords.length < minPracticeChords && <Text style={styles.secondary}>{t.needTwo}</Text>}
      {!playback.available && <Text style={styles.secondary}>{metronome.unavailable}</Text>}
      {playback.error && <Text accessibilityLiveRegion="polite" style={styles.error}>{metronome.error}</Text>}
      {storageError && <Text accessibilityLiveRegion="polite" style={styles.error}>{translations[settings.language].storageError}</Text>}
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.sequence}</Text>
      {chords.map((chord, index) => {
        const label = `${index + 1}. ${name(chord)}`;
        const move = (direction: -1 | 1) => edit(previous => ({
          ...previous, chordIds: movePracticeChord(previous.chordIds, index, direction),
        }));
        return <View key={`${chord.id}:${index}`} style={styles.row}>
          <Text style={styles.chord}>{label}</Text>
          <Action label="↑" accessibilityLabel={`${t.earlier}, ${label}`} disabled={!editing || index === 0} onPress={() => move(-1)} />
          <Action label="↓" accessibilityLabel={`${t.later}, ${label}`} disabled={!editing || index === chords.length - 1} onPress={() => move(1)} />
          <Action label="×" accessibilityLabel={`${t.remove}, ${label}`} disabled={!editing} onPress={() => edit(previous => ({
            ...previous, chordIds: previous.chordIds.filter((_, position) => position !== index),
          }))} />
        </View>;
      })}
      {full ? <Text style={styles.secondary}>{t.limit(maxPracticeChords)}</Text> : <>
        <Text accessibilityRole="header" style={styles.heading}>{t.add}</Text>
        <TextInput accessibilityLabel={t.add} placeholder={chordText.search} placeholderTextColor={palette.secondary}
          autoCapitalize="none" autoCorrect={false} keyboardAppearance={mode} value={query} onChangeText={setQuery}
          editable={editing} style={styles.input} />
        {candidates.length ? <View style={styles.candidates}>{candidates.map(chord => <Action key={chord.id}
          label={`+ ${name(chord)}`} accessibilityLabel={`${t.add} ${name(chord)}`} disabled={!editing}
          onPress={() => edit(previous => previous.chordIds.length >= maxPracticeChords ? previous
            : { ...previous, chordIds: [...previous.chordIds, chord.id] })} />)}</View>
          : <Text style={styles.secondary}>{chordText.empty}</Text>}
      </>}
    </View>
  </>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  card: { backgroundColor: palette.surface, borderRadius: radius.lg, padding: space.md, gap: space.sm,
    borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  heading: { ...type.heading, color: palette.ink },
  secondary: { ...type.caption, color: palette.secondary },
  error: { ...type.caption, color: palette.error },
  action: { minWidth: 44, minHeight: 44, paddingHorizontal: space.sm, paddingVertical: space.xs,
    borderRadius: radius.sm, backgroundColor: palette.tint, alignItems: 'center', justifyContent: 'center' },
  actionText: { ...type.body, color: palette.ink, fontWeight: '700', textAlign: 'center' },
  primary: { backgroundColor: palette.accent },
  primaryText: { color: palette.onAccent },
  dim: { opacity: 0.5 },
  tempoRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tempo: { ...type.heading, flex: 1, color: palette.ink, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  chord: { ...type.body, flex: 1, color: palette.ink },
  candidates: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  input: { ...type.body, minHeight: 48, color: palette.ink, paddingHorizontal: space.md,
    borderWidth: 1, borderRadius: radius.sm, borderColor: palette.border },
  now: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'space-between' },
  chordHeader: { flexGrow: 1, flexBasis: 100, gap: space.xs },
  current: { ...type.title, color: palette.accent },
  next: { ...type.title, color: palette.ink },
  beats: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, marginBottom: space.sm },
  beat: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: palette.tint,
    justifyContent: 'center', alignItems: 'center' },
}));
