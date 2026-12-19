import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChordDiagram } from './ChordDiagram';
import { chordPracticeTurn, chordShapePositions } from './chordPractice';
import { chordTranslations } from './chordTranslations';
import { getCatalog } from './chords';
import { space, radius, type } from './design';
import { Fretboard } from './Fretboard';
import { FingerNotationGuide, FingerNotationQuiz } from './FingerNotation';
import { GuitarPracticeScreenAwake } from './GuitarPracticeScreenAwake';
import { guitarPracticeTranslations } from './guitarPracticeTranslations';
import { initialMetronome } from './metronome';
import { metronomeTranslations } from './metronomeTranslations';
import {
  answerNoteMatch, chordChangeGoal, countSteadyTaps, firstStringNotes, noteGroups, noteMatchRounds, openStringPositions, steadyTapGoal,
} from './learningPath';
import type { LearningStep, NoteMatch } from './learningPath';
import { learningPathText } from './learningPathTranslations';
import { naturalNotes, noteLabel, noteSyllables, samePosition, showNoteNames } from './music';
import type { Position, Settings } from './music';
import { SettingsSegments } from './settingsUI';
import { StaffMeasures } from './StaffNote';
import { themedStyles } from './theme';
import { translations } from './translations';
import { useGuitarPractice } from './useGuitarPractice';
import { useMetronomePlayback } from './useMetronomePlayback';
import { PathButton } from './LearningPathButton';
import { isSequenceStep, pathSequences } from './pathSequences';
import { PathSequencePractice } from './PathSequencePractice';

type Props = { settings: Settings; onProgress: (count: number) => void; onSolved: () => void; play: (pitch: number) => void };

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
  const syllable = (note: number) => noteSyllables[language][naturalNotes.indexOf(note)];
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

function BoardPractice({ settings, onProgress, onSolved, play, step }: Props & { step: 'strings' | 'frets' | 'staff' }) {
  const { language } = settings;
  const t = learningPathText[language];
  const ui = translations[language];
  const styles = useStyles();
  const sequence = step === 'strings' ? openStringPositions : step === 'staff' ? [firstStringNotes[2], firstStringNotes[0], firstStringNotes[1]] : firstStringNotes;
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
    <StaffMeasures notes={firstStringNotes.map(position => ({ position, beats: 1 }))} language={language} meter="3/4" />
    <View style={styles.row}>{firstStringNotes.map(position => <View key={position.fret} style={styles.example}>
      <Text style={styles.muted}>{name(position)} · {ui.fret} {position.fret}</Text>
    </View>)}</View>
    <PathButton onPress={() => setShowStaffExample(false)}>{t.practice}</PathButton>
  </>;
  if (!target) return <>
    <Text accessibilityLiveRegion="polite" style={styles.good}>✓ {t.completed}</Text>
  </>;
  const staff = step === 'staff';

  return <>
    <Text style={styles.muted}>{ui.question(index + 1, sequence.length)}</Text>
    <Text accessibilityRole="header" style={styles.prompt}>
      {staff ? ui.stringLabel + ' 1'
        : step === 'strings' ? ui.fretPosition(target.string, target.fret) : ui.findPrompt(name(target), target.string)}
    </Text>
    {staff && <View style={styles.group}>
      <StaffMeasures notes={sequence.map(position => ({ position, beats: 1 }))} activeIndex={index} language={language} meter="3/4" />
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

const beginnerChords = ['Em', 'Am'] as const;

type ChordLessonProgress = { turn: number; checkedStrings: number; guitarStarted: boolean };

function ChordPractice({ settings, onProgress, onSolved, stopReference }: Props & {
  stopReference: () => Promise<void> | undefined;
}) {
  const { language } = settings;
  const t = learningPathText[language];
  const guitarText = guitarPracticeTranslations[language];
  const styles = useStyles();
  const [input, setInput] = useState<'touch' | 'guitar'>('touch');
  const [progress, setProgress] = useState<ChordLessonProgress>({ turn: 0, checkedStrings: 0, guitarStarted: false });
  const progressRef = useRef(progress);
  const [wrong, setWrong] = useState(false);
  const guitar = input === 'guitar';
  const complete = progress.turn >= chordChangeGoal;
  const turn = chordPracticeTurn(beginnerChords, progress.turn)!;
  const chord = guitar && progress.guitarStarted && !complete ? turn.next : turn.current;
  const shape = getCatalog().find(item => item.id === chord)?.shapes[0];
  const positions = guitar && shape ? chordShapePositions(shape) : [];
  const target = positions[progress.checkedStrings];
  const microphone = useGuitarPractice(guitar && !complete && !!target, stopReference, submitPitch);

  function updateProgress(next: ChordLessonProgress) {
    const previous = progressRef.current;
    progressRef.current = next;
    setProgress(next);
    setWrong(false);
    if (next.turn !== previous.turn) {
      onProgress(next.turn);
      if (next.turn === chordChangeGoal) onSolved();
    }
  }

  function submitPitch(pitch: number) {
    if (!guitar || complete || !target || progressRef.current !== progress) return;
    if (pitch !== target.pitch) {
      setWrong(true);
      return;
    }
    if (progress.checkedStrings + 1 < positions.length) {
      updateProgress({ ...progress, checkedStrings: progress.checkedStrings + 1 });
      return;
    }
    updateProgress({
      turn: progress.turn + Number(progress.guitarStarted),
      checkedStrings: 0,
      guitarStarted: true,
    });
  }

  return <>
    {!complete && <SettingsSegments options={[{ value: 'touch', label: guitarText.touch }, { value: 'guitar', label: guitarText.guitar }]}
      value={input} onChange={value => {
        if (value === input) return;
        setInput(value);
        updateProgress({ ...progressRef.current, checkedStrings: 0, guitarStarted: false });
      }} />}
    {guitar && !complete && <GuitarPracticeScreenAwake />}
    <Text accessibilityRole="header" style={styles.prompt}>{guitar && !complete ? t.playChord(chord) : chord}</Text>
    {shape && <ChordDiagram shape={shape} fretLabel={chordTranslations[language].fret} activeString={complete ? undefined : target?.string} />}
    {!guitar && <Text style={styles.body}>{t.chordGoal}</Text>}
    {complete ? <Text accessibilityLiveRegion="polite" style={styles.good}>✓ {t.completed}</Text>
      : guitar ? <>
        <Text accessibilityLiveRegion="polite" style={styles.muted}>{guitarText[microphone.status]}</Text>
        {target && <Text accessibilityLiveRegion="polite" style={styles.body}>
          {t.chordString(target.string)} · {progress.checkedStrings + 1}/{positions.length}
        </Text>}
        {(microphone.status === 'error' || microphone.status === 'denied') &&
          <PathButton secondary onPress={microphone.retry}>{guitarText.retry}</PathButton>}
      </> : <>
        <Pulse language={language} />
        <Text style={styles.muted}>{t.chordSwitch} · {progress.turn}/{chordChangeGoal}</Text>
        <ChoiceRow items={beginnerChords.map((label, value) => ({ label, value }))} pick={index => {
          if (progressRef.current !== progress) return;
          if (beginnerChords[index] !== turn.next) {
            setWrong(true);
            return;
          }
          updateProgress({ ...progress, turn: progress.turn + 1 });
        }} />
      </>}
    {wrong && <Text accessibilityLiveRegion="polite" style={styles.body}>
      {guitar ? guitarText.wrong : translations[language].tryAgain}
    </Text>}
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

export function LearningPathPractice({ step, playReference, stopReference, ...props }: Props & {
  step: LearningStep; onRestartOnMistakeChange: (enabled: boolean) => void; reset: () => void; playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined;
}) {
  if (step === 'notes') return <NoteMatchGame settings={props.settings} onProgress={props.onProgress} onSolved={props.onSolved} playReference={playReference} />;
  if (step === 'rhythm') return <PulsePractice {...props} />;
  if (step === 'chords') return <ChordPractice {...props} stopReference={stopReference} />;
  if (step === 'fingers') return <FingerPathPractice {...props} />;
  if (isSequenceStep(step)) return <PathSequencePractice {...props} phrases={pathSequences[step]}
    playReference={playReference} stopReference={stopReference} />;
  return <BoardPractice {...props} step={step} />;
}

const useStyles = themedStyles(p => StyleSheet.create({
  choice: { flexGrow: 1, minWidth: 60 },
  example: { flexGrow: 1, minWidth: 84, alignItems: 'center', gap: space.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  group: { gap: space.sm, alignItems: 'stretch' },
  body: { ...type.body, color: p.ink },
  muted: { ...type.caption, color: p.secondary },
  prompt: { ...type.heading, color: p.ink },
  good: { ...type.body, color: p.success },
  beats: { flexDirection: 'row', gap: space.sm, justifyContent: 'center' },
  beat: { color: p.ink, backgroundColor: p.tint, borderRadius: radius.pill, minWidth: 28, padding: 5, textAlign: 'center' },
  activeBeat: { backgroundColor: p.accent, color: p.onAccent },
}));
