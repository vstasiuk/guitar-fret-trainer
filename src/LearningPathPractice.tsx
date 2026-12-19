import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChordDiagram } from './ChordDiagram';
import { chordTranslations } from './chordTranslations';
import { getCatalog } from './chords';
import { space, radius, type } from './design';
import { Fretboard } from './Fretboard';
import { FingerNotationGuide, FingerNotationQuiz } from './FingerNotation';
import { initialMetronome } from './metronome';
import { metronomeTranslations } from './metronomeTranslations';
import {
  answerNoteMatch, chordChangeGoal, countSteadyTaps, firstMelody, firstStringNotes, noteGroups, noteMatchRounds, openStringPositions, steadyTapGoal,
} from './learningPath';
import type { LearningStep, NoteMatch } from './learningPath';
import { learningPathText } from './learningPathTranslations';
import { naturalNotes, noteLabel, samePosition, showNoteNames } from './music';
import type { Position, Settings } from './music';
import { staffPlacement } from './staff';
import { StaffNote } from './StaffNote';
import { themedStyles } from './theme';
import { translations } from './translations';
import { useMetronomePlayback } from './useMetronomePlayback';

type Props = { settings: Settings; onProgress: (count: number) => void; onSolved: () => void; play: (pitch: number) => void };

export function PathButton({ children, secondary, disabled, onPress }: {
  children: ReactNode; secondary?: boolean; disabled?: boolean; onPress: () => void;
}) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.action, secondary && styles.secondary, (pressed || disabled) && styles.dim]}>
    <Text style={[styles.buttonLabel, secondary && styles.secondaryLabel]}>{children}</Text>
  </Pressable>;
}

function ChoiceRow({ items, pick }: { items: { value: number; label: string }[]; pick: (value: number) => void }) {
  const styles = useStyles();
  return <View style={styles.row}>{items.map(({ value, label }) =>
    <View key={value} style={styles.choice}><PathButton secondary onPress={() => pick(value)}>{label}</PathButton></View>
  )}</View>;
}

function NoteMatchGame({ settings, onProgress, onSolved, playReference }: Omit<Props, 'play'> & { playReference?: (pitch: number) => Promise<void> }) {
  const { language } = settings;
  const t = learningPathText[language];
  const ui = translations[language];
  const styles = useStyles();
  const [group, setGroup] = useState(0);
  const [queue, setQueue] = useState<NoteMatch[]>([]);
  const [feedback, setFeedback] = useState<{ note: number; correct: boolean }>();
  const [finished, setFinished] = useState(false);
  const inAnswer = useRef(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const previewRequest = useRef(0);
  function preview(note: number) {
    if (!playReference) return;
    const request = ++previewRequest.current;
    void playReference(60 + note).then(
      () => { if (request === previewRequest.current) setAudioFailed(false); },
      () => { if (request === previewRequest.current) setAudioFailed(true); },
    );
  }
  const audioStatus = !playReference || audioFailed ? (
    <Text accessibilityLiveRegion="polite" style={styles.muted}>
      {!playReference ? metronomeTranslations[language].unavailable : t.previewError}
    </Text>
  ) : undefined;
  const question = queue[0];
  const letter = (note: number) => noteLabel(note, 'sharp');
  const syllable = (note: number) => t.syllables[naturalNotes.indexOf(note)];
  const pair = (note: number) => `${letter(note)} (${syllable(note)})`;
  if (finished) return null;

  if (feedback) return <>
    <Text accessibilityLiveRegion="polite" style={feedback.correct ? styles.good : styles.body}>
      {feedback.correct ? '✓ ' : ''}{pair(feedback.note)}{!feedback.correct && ` · ${t.matchHint}`}
    </Text>
    {playReference && <PathButton secondary onPress={() => preview(feedback.note)}>{t.listen}</PathButton>}
    {audioStatus}
    <PathButton onPress={() => {
      inAnswer.current = false;
      setFeedback(undefined);
      if (queue.length) return;
      if (group + 1 === noteMatchRounds.length) {
        setFinished(true);
        onSolved();
      } else setGroup(group + 1);
    }}>{ui.next}</PathButton>
  </>;

  if (!question) return <>
    <Text style={styles.muted}>{ui.question(group + 1, noteGroups.length)}</Text>
    <ChoiceRow items={noteGroups[group].map(value => ({ value, label: pair(value) }))} pick={preview} />
    {audioStatus}
    <PathButton onPress={() => setQueue(noteMatchRounds[group])}>{t.practice}</PathButton>
  </>;

  return <>
    <Text accessibilityRole="header" style={styles.prompt}>
      {question.reverse ? t.matchBack : t.match} {question.reverse ? syllable(question.note) : letter(question.note)}
    </Text>
    {playReference && <PathButton secondary onPress={() => preview(question.note)}>{t.listen}</PathButton>}
    {audioStatus}
    <ChoiceRow items={question.options.map(value => ({ value, label: question.reverse ? letter(value) : syllable(value) }))}
      pick={value => {
        if (inAnswer.current) return;
        inAnswer.current = true;
        const correct = question.note === value;
        preview(value);
        const remaining = answerNoteMatch(queue, value);
        setQueue(remaining);
        if (correct) {
          const previousGroups = noteMatchRounds.slice(0, group).reduce((total, round) => total + round.length, 0);
          onProgress(previousGroups + noteMatchRounds[group].length - remaining.length);
        }
        setFeedback({ note: question.note, correct });
      }} />
  </>;
}

function Pulse({ language }: { language: Settings['language'] }) {
  const playback = useMetronomePlayback();
  const styles = useStyles();
  const t = learningPathText[language];
  const audio = metronomeTranslations[language];
  if (!playback.available) return null;
  return <View style={styles.group}>
    {playback.playing && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.beats}>
      {[0, 1, 2, 3].map(beat => <Text key={beat}
        style={[styles.beat, playback.beat.beat === beat && styles.activeBeat]}>{beat + 1}</Text>)}
    </View>}
    <PathButton secondary disabled={playback.busy} onPress={() => {
      if (playback.playing) void playback.stop();
      else void playback.start(initialMetronome);
    }}>{playback.playing ? audio.stop : t.rhythmCheck}</PathButton>
    {playback.error && <Text accessibilityLiveRegion="polite" style={styles.muted}>{audio.error}</Text>}
  </View>;
}

function PulsePractice({ settings, onProgress, onSolved }: Props) {
  const t = learningPathText[settings.language];
  const styles = useStyles();
  const taps = useRef<number[]>([]);
  const [count, setCount] = useState(0);
  const [reset, setReset] = useState(false);
  return <>
    {count < steadyTapGoal && <Pulse language={settings.language} />}
    <Text accessibilityLiveRegion="polite" style={styles.body}>{t.beat} {count} / {steadyTapGoal}</Text>
    {reset && <Text accessibilityLiveRegion="polite" style={styles.muted}>{t.pulseReset}</Text>}
    {count < steadyTapGoal && <PathButton onPress={() => {
      if (taps.current.length >= steadyTapGoal) return;
      const times = [...taps.current, Date.now()];
      const steady = countSteadyTaps(times);
      taps.current = times.slice(-steady);
      setCount(steady);
      setReset(steady < times.length);
      onProgress(steady);
      if (steady === steadyTapGoal) onSolved();
    }}>{t.pulse}</PathButton>}
  </>;
}

function BoardPractice({ settings, onProgress, onSolved, play, reset, step }: Props & { step: 'strings' | 'frets' | 'staff' | 'melody'; reset: () => void }) {
  const { language } = settings;
  const t = learningPathText[language];
  const ui = translations[language];
  const styles = useStyles();
  const sequence = step === 'strings' ? openStringPositions : step === 'melody' ? firstMelody
    : step === 'staff' ? [firstStringNotes[2], firstStringNotes[0], firstStringNotes[1]] : firstStringNotes;
  const [index, setIndex] = useState(0);
  const [showStaffExample, setShowStaffExample] = useState(step === 'staff');
  const [wrong, setWrong] = useState<Position>();
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState<Position>();
  const positionIndex = useRef(0);
  const target = sequence[index];
  const name = (position: Position) => showNoteNames(noteLabel(position.note, 'sharp'), language);
  const boardSettings: Settings = { ...settings, strings: step === 'strings' ? [1, 6] : [1],
    first: 0, last: step === 'strings' ? 1 : 3, mode: 'basic', noteDisplay: 'letters' };
  if (showStaffExample) return <>
    <View style={styles.row}>{firstStringNotes.map(position => <View key={position.fret} style={styles.example}>
      <StaffNote placement={staffPlacement(position.pitch, 'sharp')} label={name(position)} />
      <Text style={styles.muted}>{name(position)} · {ui.fret} {position.fret}</Text>
    </View>)}</View>
    <PathButton onPress={() => setShowStaffExample(false)}>{t.practice}</PathButton>
  </>;
  if (!target) return <>
    <Text accessibilityLiveRegion="polite" style={styles.good}>✓ {t.completed}</Text>
    {step === 'melody' && <PathButton secondary onPress={() => {
      positionIndex.current = 0;
      reset();
      setIndex(0);
      setFeedback(undefined);
    }}>{t.review}</PathButton>}
  </>;
  const staff = step === 'staff' ? staffPlacement(target.pitch, 'sharp') : undefined;

  return <>
    {step === 'melody' && <>
      <Pulse language={language} />
      <Text style={styles.muted}>{t.melodyCue}</Text>
      <View style={styles.row}>{sequence.map((position, item) =>
        <Text key={item} style={[styles.sequenceNote, item < index && styles.good, item === index && styles.sequenceActive]}>
          {name(position)}
        </Text>)}</View>
    </>}
    <Text style={styles.muted}>{ui.question(index + 1, sequence.length)}</Text>
    <Text accessibilityRole="header" style={styles.prompt}>
      {staff ? ui.stringLabel + ' 1'
        : step === 'strings' ? ui.fretPosition(target.string, target.fret) : ui.findPrompt(name(target), target.string)}
    </Text>
    {staff && <View style={styles.group}>
      <StaffNote placement={staff} label={showNoteNames(staff.label, language)} />
      {hint && <Text style={styles.body}>{name(target)}</Text>}
      {!hint && <PathButton secondary onPress={() => setHint(true)}>{t.staffHint}</PathButton>}
    </View>}
    <Fretboard settings={boardSettings} hideInactiveStrings={step !== 'strings'} tapped={wrong} found={feedback ? [feedback] : undefined}
      onSelect={position => {
        if (positionIndex.current !== index) return;
        play(position.pitch);
        if (!samePosition(position, target)) {
          setFeedback(undefined);
          setWrong(position);
          return;
        }
        positionIndex.current += 1;
        setHint(false);
        setWrong(undefined);
        setFeedback(position);
        setIndex(index + 1);
        onProgress(index + 1);
        if (index + 1 === sequence.length) onSolved();
      }} />
    {wrong && <Text accessibilityLiveRegion="polite" style={styles.body}>{ui.tryAgain}</Text>}
    {feedback && !wrong && <Text accessibilityLiveRegion="polite" style={styles.good}>✓ {name(feedback)}</Text>}
  </>;
}

function ChordPractice({ settings, onProgress, onSolved }: Props) {
  const { language } = settings;
  const t = learningPathText[language];
  const styles = useStyles();
  const [turn, setTurn] = useState(0);
  const [wrong, setWrong] = useState(false);
  const turnRef = useRef(0);
  const chord = turn % 2 === 0 ? 'Em' : 'Am';
  const next = chord === 'Em' ? 'Am' : 'Em';
  const shape = getCatalog().find(item => item.id === chord)?.shapes[0];
  return <>
    <Text accessibilityRole="header" style={styles.prompt}>{chord}</Text>
    {shape && <ChordDiagram shape={shape} fretLabel={chordTranslations[language].fret} />}
    <Text style={styles.body}>{t.chordGoal}</Text>
    {turn < chordChangeGoal && <>
      <Pulse language={language} />
      <Text style={styles.muted}>{t.chordSwitch} · {turn}/{chordChangeGoal}</Text>
      <ChoiceRow items={[{ value: 0, label: 'Em' }, { value: 1, label: 'Am' }]} pick={index => {
        if (turnRef.current !== turn) return;
        if ((index === 0 ? 'Em' : 'Am') !== next) {
          setWrong(true);
          return;
        }
        turnRef.current += 1;
        setWrong(false);
        setTurn(turn + 1);
        onProgress(turn + 1);
        if (turn + 1 === chordChangeGoal) onSolved();
      }} />
      {wrong && <Text accessibilityLiveRegion="polite" style={styles.body}>{translations[language].tryAgain}</Text>}
    </>}
  </>;
}

function FingerPathPractice({ settings, onProgress, onSolved }: Props) {
  const [ready, setReady] = useState(false);
  const { language } = settings;
  if (!ready) return <>
    <FingerNotationGuide language={language} />
    <PathButton onPress={() => setReady(true)}>{learningPathText[language].practice}</PathButton>
  </>;
  return <FingerNotationQuiz language={language} onProgress={onProgress} onSolved={onSolved} />;
}

export function LearningPathPractice({ step, playReference, ...props }: Props & {
  step: LearningStep; reset: () => void; playReference?: (pitch: number) => Promise<void>;
}) {
  if (step === 'notes') return <NoteMatchGame settings={props.settings} onProgress={props.onProgress} onSolved={props.onSolved} playReference={playReference} />;
  if (step === 'rhythm') return <PulsePractice {...props} />;
  if (step === 'chords') return <ChordPractice {...props} />;
  if (step === 'fingers') return <FingerPathPractice {...props} />;
  return <BoardPractice {...props} step={step} />;
}

const useStyles = themedStyles(p => StyleSheet.create({
  action: { backgroundColor: p.accent, borderRadius: radius.md, minHeight: 48, padding: space.md, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: p.tint },
  buttonLabel: { ...type.button, color: p.onAccent, textAlign: 'center' },
  secondaryLabel: { color: p.ink },
  choice: { flexGrow: 1, minWidth: 60 },
  example: { flexGrow: 1, minWidth: 84, alignItems: 'center', gap: space.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  group: { gap: space.sm, alignItems: 'stretch' },
  dim: { opacity: 0.58 },
  body: { ...type.body, color: p.ink },
  muted: { ...type.caption, color: p.secondary },
  prompt: { ...type.heading, color: p.ink },
  good: { ...type.body, color: p.success },
  beats: { flexDirection: 'row', gap: space.sm, justifyContent: 'center' },
  beat: { color: p.ink, backgroundColor: p.tint, borderRadius: radius.pill, minWidth: 28, padding: 5, textAlign: 'center' },
  activeBeat: { backgroundColor: p.accent, color: p.onAccent },
  sequenceNote: { ...type.caption, color: p.secondary, padding: 5, borderRadius: radius.sm },
  sequenceActive: { backgroundColor: p.accent, color: p.onAccent },
}));
