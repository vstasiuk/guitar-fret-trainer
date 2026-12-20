import { chordDegreeColor } from './chords';
import { pentatonicBoxes, pentatonicPracticeBox, pentatonicSharedNotes, pentatonicTone } from './pentatonic';
import { pentatonicText } from './pentatonicTranslations';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { Fretboard } from './Fretboard';
import { GuitarPracticeScreenAwake } from './GuitarPracticeScreenAwake';
import { guitarPracticeTranslations } from './guitarPracticeTranslations';
import { PathButton } from './LearningPathButton';
import { learningPathText } from './learningPathTranslations';
import { beatsInBar, initialMetronome, tempo } from './metronome';
import type { Meter } from './metronome';
import { metronomeTranslations } from './metronomeTranslations';
import { noteLabel, positionKey, showNoteNames } from './music';
import type { Language, Position, Settings } from './music';
import { matchesSequenceNote } from './pathSequences';
import type { SequenceNote, SequencePhrase } from './pathSequences';
import { pathSequenceText } from './pathSequenceTranslations';
import { SettingsSegments, SettingsSwitch } from './settingsUI';
import { measureRows } from './staff';
import { StaffMeasures } from './StaffNote';
import { themedStyles } from './theme';
import { translations } from './translations';
import { useGuitarPractice } from './useGuitarPractice';
import { useMetronomePlayback } from './useMetronomePlayback';

type DemoRun = { timer?: ReturnType<typeof setTimeout> };

export function PathSequencePractice({ settings, phrases, play, playReference, stopReference, onProgress, onSolved, reset, onRestartOnMistakeChange }: {
  settings: Settings;
  phrases: readonly SequencePhrase[];
  play: (pitch: number) => void;
  playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined;
  onProgress: (count: number) => void;
  onSolved?: () => void;
  reset?: () => void;
  onRestartOnMistakeChange: (enabled: boolean) => void;
}) {
  const { language } = settings;
  const t = pathSequenceText[language];
  const pathText = learningPathText[language];
  const guitarText = guitarPracticeTranslations[language];
  const metroText = metronomeTranslations[language];
  const ui = translations[language];
  const styles = useStyles();

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState<'touch' | 'guitar'>(() =>
    phrases[0].id === 'pentatonic' ? settings.findInput : 'touch');
  const [notation, setNotation] = useState<'tab' | 'staff'>(phrases[0].id === 'firstMelody' ? 'staff' : 'tab');
  const [bpm, setBpm] = useState(phrases[0].bpm);
  const [wrong, setWrong] = useState(false);
  const [demoNote, setDemoNote] = useState<number>();
  const [demoError, setDemoError] = useState(false);
  const [visualPulse, setVisualPulse] = useState(false);
  const [visualBeat, setVisualBeat] = useState(0);
  const changingInput = useRef(false);
  const cursor = useRef(0);
  const demo = useRef<DemoRun | null>(null);
  const metronome = useMetronomePlayback();

  const phrase = phrases[phraseIndex];
  const meter = phrase.meter ?? initialMetronome.meter;
  const beatCount = beatsInBar(meter);
  const target = phrase.notes[index];
  const pentatonic = phrase.id === 'pentatonic';
  const piece = phrase.id === 'imported' || phrase.id === 'pentatonic' ? undefined : t.pieces[phrase.id];
  const description = [phrase.phraseCount > 1 && t.phrase(phrase.number, phrase.phraseCount), piece?.[1], pentatonic && pentatonicText[language].tasks[phrase.number - 1]].filter(Boolean).join(' · ');
  const guitar = input === 'guitar';
  const playingDemo = demoNote !== undefined;
  const runningPulse = guitar ? visualPulse : metronome.playing;
  const activeBeat = guitar ? visualBeat : metronome.beat.beat;
  const source = playingDemo ? phrase.notes[demoNote] : target;
  const activeNote = demoNote ?? index;
  const box = pentatonic && source ? pentatonicPracticeBox(phrase.number, activeNote) : undefined;
  const previousBox = box !== undefined && activeNote > 0 ? pentatonicPracticeBox(phrase.number, activeNote - 1) : undefined;
  const example = box === undefined ? undefined : pentatonicBoxes[box];
  const shared = box !== undefined && previousBox !== undefined && box !== previousBox
    ? pentatonicSharedNotes(box, previousBox) : undefined;
  const boardSettings: Settings = {
    ...settings, first: 0,
    last: Math.max(3, ...phrase.notes.map(note => note.position.fret)),
    strings: [...new Set(phrase.notes.map(note => note.position.string))],
    mode: 'basic', noteDisplay: 'letters',
    ...(example && {
      first: Math.min(...example.map(position => position.fret)),
      last: Math.max(...example.map(position => position.fret)),
      strings: [...new Set(example.map(position => position.string))],
    }),
  };

  const cancelDemo = useCallback((update = true) => {
    if (demo.current) {
      clearTimeout(demo.current.timer);
      demo.current = null;
      void stopReference()?.catch(() => undefined);
    }
    if (update) setDemoNote(undefined);
  }, [stopReference]);

  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        cancelDemo();
        setVisualPulse(false);
      }
    });
    return () => {
      listener.remove();
      cancelDemo(false);
    };
  }, [cancelDemo]);

  useEffect(() => {
    if (!visualPulse) return;
    const timer = setInterval(() => setVisualBeat(beat => (beat + 1) % beatCount), 60_000 / bpm);
    return () => clearInterval(timer);
  }, [beatCount, bpm, visualPulse]);

  const microphone = useGuitarPractice(guitar && !!target, stopReference, submit);

  function submit(answer: number | Position) {
    if (!target || cursor.current !== index || demo.current || changingInput.current) return;
    if (!matchesSequenceNote(target, answer)) {
      if (settings.restartMelodyOnMistake) restart(phraseIndex, true);
      else setWrong(true);
      return;
    }
    const next = ++cursor.current;
    setWrong(false);
    setIndex(next);
    if (next === phrase.notes.length) {
      onProgress(phraseIndex + 1);
      void metronome.stop();
      setVisualPulse(false);
      if (phraseIndex + 1 === phrases.length) onSolved?.();
    }
  }

  async function changeInput(next: 'touch' | 'guitar') {
    if (input === next || demo.current || changingInput.current) return;
    changingInput.current = true;
    try {
      await metronome.stop();
      setInput(next);
      setWrong(false);
      setVisualPulse(false);
    } finally {
      changingInput.current = false;
    }
  }

  function nextPhrase(next: number) {
    cursor.current = 0;
    reset?.();
    onProgress(next);
    setIndex(0);
    setWrong(false);
    setDemoError(false);
    setVisualPulse(false);
    setBpm(next === phraseIndex ? bpm : phrases[next].bpm);
    setPhraseIndex(next);
  }

  function restart(next = 0, afterMistake = false) {
    cancelDemo();
    void metronome.stop();
    nextPhrase(next);
    setWrong(afterMistake);
  }

  async function startDemo() {
    if (!playReference || demo.current || guitar || changingInput.current) return;
    const playSample = playReference;
    const run: DemoRun = {};
    demo.current = run;
    setDemoNote(0);
    setDemoError(false);
    await metronome.stop();
    if (demo.current !== run) return;
    let scheduledAt = performance.now();

    async function playNext(position: number) {
      if (demo.current !== run) return;
      const note = phrase.notes[position];
      if (!note) {
        cancelDemo();
        return;
      }
      setDemoNote(position);
      try {
        await playSample(note.position.pitch);
      } catch {
        if (demo.current === run) {
          cancelDemo();
          setDemoError(true);
        }
        return;
      }
      if (demo.current !== run) return;
      scheduledAt += note.beats * 60_000 / bpm;
      run.timer = setTimeout(() => { void playNext(position + 1); }, Math.max(0, scheduledAt - performance.now()));
    }
    void playNext(0);
  }

  return <View style={styles.group}>
    {!!target && guitar && <GuitarPracticeScreenAwake />}
    {piece && <Text accessibilityRole="header" style={styles.title}>{piece[0]}</Text>}
    {description && <Text style={styles.muted}>{description}</Text>}
    {target && <>
      <SettingsSegments options={[{ value: 'touch', label: guitarText.touch }, { value: 'guitar', label: guitarText.guitar }]}
        value={input} onChange={value => { void changeInput(value); }} />
      <SettingsSegments options={[{ value: 'tab', label: t.tablature }, { value: 'staff', label: t.staff }]}
        value={notation} onChange={setNotation} />
    </>}
    <PathButton secondary onPress={() => restart()}>{t.restart}</PathButton>
    <SettingsSwitch icon="↺" label={t.restartOnMistake} value={settings.restartMelodyOnMistake}
      onChange={onRestartOnMistakeChange} />
    {notation === 'tab' ? <TabMeasures language={language} notes={phrase.notes} index={demoNote ?? index} meter={meter} />
      : <StaffMeasures notes={phrase.notes} activeIndex={demoNote ?? index} language={language} meter={meter} />}
    {source && <>
      {notation === 'staff' && <Text style={styles.body} accessibilityLiveRegion="polite">
        {showNoteNames(noteLabel(source.position.note, 'sharp'), language)}
      </Text>}
      {piece && <Text style={styles.body}>{t.fretFinger} · {source.finger || t.open}    {t.pluckFinger} · {source.pluck}</Text>}
    </>}
    {target && <>
      {guitar ? <>
        <Text accessibilityLiveRegion="polite" style={styles.muted}>{guitarText[microphone.status]}</Text>
        {(microphone.status === 'error' || microphone.status === 'denied') &&
          <PathButton secondary onPress={microphone.retry}>{guitarText.retry}</PathButton>}
      </> : null}
      {(!guitar || pentatonic) && <Fretboard settings={boardSettings} hideInactiveStrings reference={source?.position}
        example={example}
        labelFor={pentatonic ? position => (shared?.has(positionKey(position)) ? '○ ' : '') + (pentatonicTone(position)?.name ?? '') : undefined}
        colorFor={pentatonic ? position => {
          const tone = pentatonicTone(position);
          return tone ? chordDegreeColor(tone.degree) : undefined;
        } : undefined}
        onSelect={guitar || playingDemo ? undefined : position => { play(position.pitch); submit(position); }} />}
      {!guitar && !playReference && <Text style={styles.muted}>{metroText.unavailable}</Text>}
      {wrong && <Text accessibilityLiveRegion="polite" style={styles.body}>
        {settings.restartMelodyOnMistake ? t.restarted : guitar ? guitarText.wrong : ui.tryAgain}
      </Text>}
      <View style={styles.controls}>
        <PathButton secondary disabled={runningPulse || playingDemo || metronome.busy} onPress={() => setBpm(tempo(bpm - 5))}>−5</PathButton>
        <Text style={styles.body}>{bpm} BPM</Text>
        <PathButton secondary disabled={runningPulse || playingDemo || metronome.busy} onPress={() => setBpm(tempo(bpm + 5))}>+5</PathButton>
      </View>
      {(guitar || metronome.available) && <PathButton secondary disabled={metronome.busy || playingDemo} onPress={() => {
        if (guitar) {
          setVisualBeat(0);
          setVisualPulse(value => !value);
        } else if (metronome.playing) void metronome.stop();
        else void metronome.start({ ...initialMetronome, bpm, meter });
      }}>{runningPulse ? metroText.stop : guitar ? t.visualPulse : metroText.title}</PathButton>}
      {runningPulse && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.beats}>
        {Array.from({ length: beatCount }, (_, beat) => <Text key={beat} style={[styles.beat, activeBeat === beat && styles.activeBeat]}>{beat + 1}</Text>)}
      </View>}
      {runningPulse && <Text style={styles.muted}>{t.rehearsal}</Text>}
      {metronome.error && <Text accessibilityLiveRegion="polite" style={styles.muted}>{metroText.error}</Text>}
    </>}
    {!guitar && playReference && <PathButton secondary onPress={() => {
      if (demo.current) cancelDemo();
      else void startDemo();
    }}>{playingDemo ? metroText.stop : t.listen}</PathButton>}
    {demoError && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.demoError}</Text>}
    {!target && !playingDemo && <>
      <Text accessibilityLiveRegion="polite" style={styles.good}>✓ {pathText.completed}</Text>
      {phraseIndex + 1 < phrases.length && <PathButton onPress={() => nextPhrase(phraseIndex + 1)}>{t.next}</PathButton>}
      {phrases.length > 1 && <PathButton secondary onPress={() => nextPhrase(phraseIndex)}>{t.repeat}</PathButton>}
    </>}
  </View>;
}

function TabMeasures({ language, notes, index, meter }: { language: Language; notes: SequenceNote[]; index: number; meter: Meter }) {
  const styles = useStyles();
  const ui = translations[language];
  return <View style={styles.group}>
    {measureRows(notes, meter).map((row, rowIndex) => {
      const position = row.flat().find(item => item.index === index)?.note.position;
      return <View key={rowIndex} accessible={!!position}
        accessibilityLabel={position ? ui.fretPosition(position.string, position.fret) : undefined} style={styles.tab}>
        {[1, 2, 3, 4, 5, 6].map(string => <View key={string} style={styles.tabRow}>
          <Text style={styles.tabString}>{string}</Text>
          {row.map(measure => <View key={measure[0].index} style={styles.tabMeasure}>
            {measure.map(({ note, index: noteIndex }) => {
              const active = noteIndex === index;
              return <View key={noteIndex} style={[styles.tabCell, active && styles.activeTabCell]}>
                <View style={styles.tabLine} />
                {note.position.string === string &&
                  <Text style={[styles.tabNumber, active && styles.activeTabNumber]}>{note.position.fret}</Text>}
              </View>;
            })}
          </View>)}
        </View>)}
      </View>;
    })}
  </View>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  group: { gap: space.sm },
  title: { ...type.heading, color: p.ink },
  body: { ...type.body, color: p.ink },
  muted: { ...type.caption, color: p.secondary },
  good: { ...type.body, color: p.success },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.md },
  tab: { padding: space.sm, backgroundColor: p.surface, borderRadius: radius.md },
  tabRow: { flexDirection: 'row', alignItems: 'center' },
  tabString: { ...type.caption, color: p.secondary, width: 28, textAlign: 'center' },
  tabMeasure: { flex: 1, flexDirection: 'row', borderRightWidth: 1, borderColor: p.secondary },
  tabCell: { flex: 1, minHeight: 24, justifyContent: 'center', alignItems: 'center' },
  activeTabCell: { backgroundColor: p.tint },
  tabLine: { position: 'absolute', width: '100%', height: 1, backgroundColor: p.border },
  tabNumber: { minWidth: 22, textAlign: 'center', borderRadius: radius.sm, backgroundColor: p.surface, color: p.ink, fontWeight: '700' },
  activeTabNumber: { backgroundColor: p.accent, color: p.onAccent },
  beats: { flexDirection: 'row', gap: space.sm, justifyContent: 'center' },
  beat: { color: p.ink, backgroundColor: p.tint, borderRadius: radius.pill, minWidth: 28, padding: 5, textAlign: 'center' },
  activeBeat: { backgroundColor: p.accent, color: p.onAccent },
}));
