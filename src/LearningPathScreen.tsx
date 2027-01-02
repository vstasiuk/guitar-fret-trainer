import { starterSteps } from './fullAccessContent';
import { fullAccessText } from './fullAccessText';
import { pentatonicPhrases } from './pentatonic';
import { cagedText } from './cagedTranslations';
import { HarmonyExercise } from './HarmonyExercise';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { learningActivitySize, learningSteps, nextLearningStep } from './learningPath';
import type { LearningProgress, LearningStep } from './learningPath';
import { LearningPathPractice } from './LearningPathPractice';
import { PathButton } from './LearningPathButton';
import { learningPathText } from './learningPathTranslations';
import type { Settings } from './music';
import { PathSequencePractice } from './PathSequencePractice';
import { isSequenceStep, sequenceWorks } from './pathSequences';
import type { SequenceWork } from './pathSequences';
import { pathSequenceText } from './pathSequenceTranslations';
import { SettingsDivider, SettingsGroup, SettingsRow, useSettingsStyles } from './settingsUI';
import { theoryLesson } from './theory';
import type { TheoryTopic } from './theory';
import { themedStyles } from './theme';
import { translations } from './translations';

const stepIcons: Record<LearningStep, string> = {
  notes: '♪', strings: '≡', rhythm: '◴', frets: '▦', staff: '♬', fingers: '☞', chords: '⇄', harmony: '♯', caged: '▦', sevenths: '♬', melody: '♫', scales: '↗', classicalMelodies: '♪', etudes: '♬', pentatonic: '↗',
};

const stepTheory: Partial<Record<LearningStep, readonly TheoryTopic[]>> = {
  notes: ['notes'],
  strings: ['guitarParts', 'standardTuning'],
  rhythm: ['durations', 'meters'],
  frets: ['frets', 'unison', 'octaves'],
  staff: ['staff', 'staffAndTab'],
  fingers: ['fingers'],
  chords: ['triads', 'progression'],
  harmony: ['intervals', 'triads', 'fifths'],
  sevenths: ['sevenths'],
  melody: ['tablature', 'staffAndTab'],
  scales: ['major', 'minor'],
  pentatonic: ['pentatonic'],
  classicalMelodies: ['staffAndTab', 'meters'],
  etudes: ['fingers', 'tablature'],
};

export function LearningPathScreen({ settings, fullAccess, step, progress, readError, retry, save, open, scrollTo, play, playReference, stopReference, openTheory, openCagedTheory, onRestartOnMistakeChange }: {
  settings: Settings;
  fullAccess: boolean;
  step?: LearningStep;
  progress?: LearningProgress;
  readError: boolean;
  retry: () => void;
  save: (step?: LearningStep) => Promise<LearningProgress>;
  open: (step?: LearningStep) => void;
  openTheory: (topic: TheoryTopic) => void;
  openCagedTheory: () => void;
  scrollTo: (y: number, animated: boolean) => void;
  play: (pitch: number) => void;
  playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined;
  onRestartOnMistakeChange: (enabled: boolean) => void;
}) {
  const t = learningPathText[settings.language];
  const styles = useStyles();
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const activeStep = useRef(step);
  activeStep.current = step;
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function changeStep(action: () => Promise<void>, next?: LearningStep) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(false);
    try {
      await action();
      if (mounted.current && activeStep.current === step) open(next);
    } catch {
      if (mounted.current && activeStep.current === step) setError(true);
    } finally {
      busy.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  if (!progress) return readError ? <>
    <Text accessibilityLiveRegion="polite" style={styles.body}>{t.storageError}</Text>
    <PathButton secondary onPress={retry}>{t.retry}</PathButton>
  </> : <Text style={styles.muted}>{t.loading}</Text>;

  if (step) return <LearningLesson key={step} settings={settings} step={step} openTheory={openTheory} openCagedTheory={openCagedTheory} play={play} playReference={playReference} stopReference={stopReference}
    onRestartOnMistakeChange={onRestartOnMistakeChange}
    saving={saving} error={error} finish={() => void changeStep(async () => { await save(step); })} />;

  const current = nextLearningStep(progress);
  return <>
    <View style={styles.intro}>
      <Text accessibilityRole="header" style={styles.title}>{t.chapter}</Text>
      <Text style={styles.body}>{current ? t.goal : t.finished}</Text>
      <PathProgress
        completed={progress.completed.length}
        total={learningSteps.length}
        label={t.progress(progress.completed.length, learningSteps.length)}
      />
    </View>
    {error && <Text accessibilityLiveRegion="polite" style={styles.body}>{t.storageError}</Text>}
    <PathTrail key={current ?? 'finished'} settings={settings} fullAccess={fullAccess} progress={progress} current={current} saving={saving}
      scrollTo={scrollTo} open={selected => void changeStep(async () => {
        if (!progress.started) await save();
      }, selected)} />
  </>;
}

function PathTrail({ settings, fullAccess, progress, current, saving, scrollTo, open }: {
  settings: Settings; fullAccess: boolean; progress: LearningProgress; current?: LearningStep; saving: boolean;
  scrollTo: (y: number, animated: boolean) => void; open: (step: LearningStep) => void;
}) {
  const t = learningPathText[settings.language];
  const styles = useStyles();
  const offset = useRef<number | undefined>(undefined);
  const target = useRef<number | undefined>(undefined);
  const focused = useRef(false);
  function focusCurrent() {
    if (focused.current || offset.current === undefined || target.current === undefined) return;
    focused.current = true;
    scrollTo(Math.max(0, offset.current + target.current - space.md), true);
  }

  return <View onLayout={event => {
    offset.current = event.nativeEvent.layout.y;
    focusCurrent();
  }}>
    {learningSteps.map((step, index) => {
      const locked = !fullAccess && !starterSteps.has(step);
      const done = progress.completed.includes(step);
      const next = step === current;
      const bend = index % 2 === 0;
      return <View key={step} style={styles.stop} onLayout={event => {
        if (!next || index === 0) return;
        target.current = event.nativeEvent.layout.y;
        focusCurrent();
      }}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.rail}>
          {index > 0 && <View style={[styles.segment, styles.before, bend && styles.bend, done && styles.segmentDone]} />}
          {index < learningSteps.length - 1 &&
            <View style={[styles.segment, styles.after, !bend && styles.bend, done && styles.segmentDone]} />}
          <View style={[styles.pin, bend && styles.shiftPin, done && styles.donePin, next && styles.nextPin]}>
            <Text style={[styles.pinText, done && styles.onPin]}>{done ? '✓' : stepIcons[step]}</Text>
          </View>
        </View>
        <View style={[styles.stopCard, done && styles.doneCard, next && styles.nextCard]}>
          {next && <Text style={styles.eyebrow}>{t.nextUp}</Text>}
          <Text accessibilityRole="header" style={styles.stopTitle}>{t.steps[step][0]}</Text>
          <Text style={done ? styles.doneLabel : styles.muted}>
            {done ? t.completed : next ? t.steps[step][1] : t.notCompleted}
          </Text>
          <PathButton secondary={!next} disabled={saving} onPress={() => open(step)}>
            {locked ? fullAccessText[settings.language].unlock : done ? t.review : t.begin}
          </PathButton>
        </View>
      </View>;
    })}
  </View>;
}

function LearningLesson({ settings, step, openTheory, openCagedTheory, play, playReference, stopReference, onRestartOnMistakeChange, finish, saving, error }: {
  settings: Settings; step: LearningStep; openTheory: (topic: TheoryTopic) => void; openCagedTheory: () => void;
  play: (pitch: number) => void; playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined; finish: () => void; saving: boolean; error: boolean;
  onRestartOnMistakeChange: (enabled: boolean) => void;
}) {
  const [solved, setSolved] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [selected, setSelected] = useState<SequenceWork>();
  const t = learningPathText[settings.language];
  const sequenceText = pathSequenceText[settings.language];
  const styles = useStyles();
  const ui = useSettingsStyles();
  const sequence = isSequenceStep(step);
  const works = sequence ? sequenceWorks(step) : [];
  const work = step === 'melody' ? works[0] : selected;
  const total = work?.phrases.length ?? learningActivitySize[step];

  function choose(work?: SequenceWork) {
    setSelected(work);
    setCompleted(0);
    setSolved(false);
  }

  const topics = stepTheory[step] ?? [];
  const theoryLinks = (topics.length > 0 || step === 'caged') && (
    <SettingsGroup title={translations[settings.language].theory}>
      {topics.map((topic, index) => <View key={topic}>
        {index > 0 && <SettingsDivider />}
        <SettingsRow icon="≡" label={theoryLesson(settings.language, topic).title} onPress={() => openTheory(topic)} />
      </View>)}
      {step === 'caged' && <SettingsRow icon="▦" label={cagedText[settings.language].title} onPress={openCagedTheory} />}
    </SettingsGroup>
  );

  if (sequence && !work) return <View style={styles.lesson}>
    <Text style={styles.body}>{t.steps[step][1]}</Text>
    {theoryLinks}
    {works.map(item => <View key={item.id} style={ui.card}>
      <SettingsRow icon="♪" label={sequenceText.pieces[item.id][0]}
        value={`${sequenceText.difficulty[item.level - 1]} · ${sequenceText.phraseCount(item.phrases.length)}`}
        onPress={() => choose(item)} />
    </View>)}
  </View>;

  return <View style={styles.lesson}>
    <PathProgress completed={completed} total={total}
      label={work ? sequenceText.phrasesDone(completed, total) : t.lessonProgress(completed, total)} />
    {theoryLinks}
    {work ? <>
      {step !== 'melody' && <PathButton secondary onPress={() => choose()}>{sequenceText.choose}</PathButton>}
      <PathSequencePractice key={work.id} phrases={work.phrases} settings={settings} play={play}
        playReference={playReference} stopReference={stopReference} onRestartOnMistakeChange={onRestartOnMistakeChange}
        onProgress={setCompleted} onSolved={() => setSolved(true)} reset={() => setSolved(false)} />
    </> : !sequence && <>
      <Text style={styles.body}>{t.steps[step][1]}</Text>
      {step === 'pentatonic' ? <PathSequencePractice settings={settings} phrases={pentatonicPhrases} play={play}
        playReference={playReference} stopReference={stopReference} onRestartOnMistakeChange={onRestartOnMistakeChange}
        onProgress={setCompleted} onSolved={() => setSolved(true)} reset={() => setSolved(false)} />
        : step === 'harmony' || step === 'caged' || step === 'sevenths' ? <HarmonyExercise exercise={step} settings={settings} play={play} stopReference={stopReference}
        onProgress={setCompleted} onSolved={() => setSolved(true)}
        onRestart={() => { setCompleted(0); setSolved(false); }} />
        : <LearningPathPractice step={step} settings={settings} play={play} playReference={playReference} stopReference={stopReference}
          onProgress={setCompleted} onSolved={() => setSolved(true)} />}
    </>}
    {error && <Text accessibilityLiveRegion="polite" style={styles.body}>{t.storageError}</Text>}
    {solved && <PathButton disabled={saving} onPress={finish}>{t.check}</PathButton>}
  </View>;
}

export function PathProgress({ completed, total, label }: { completed: number; total: number; label: string }) {
  const styles = useStyles();
  return <View style={styles.progressGroup} accessible accessibilityRole="progressbar"
    accessibilityValue={{ min: 0, max: total, now: completed, text: label }}>
    <View style={styles.progress}>
      <View style={[styles.progressFill, { width: `${completed / total * 100}%` }]} />
    </View>
    <Text style={styles.muted}>{label}</Text>
  </View>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  intro: { gap: space.sm, backgroundColor: p.tint, borderRadius: radius.xl, padding: space.lg },
  title: { ...type.heading, color: p.ink },
  body: { ...type.body, color: p.ink },
  muted: { ...type.caption, color: p.secondary },
  progressGroup: { gap: space.xs },
  progress: { height: 6, backgroundColor: p.track, borderRadius: radius.pill, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: p.accent },
  stop: { flexDirection: 'row', gap: space.sm, paddingBottom: space.md },
  rail: { width: 54, alignItems: 'center', alignSelf: 'stretch' },
  pin: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
    marginTop: space.md, backgroundColor: p.tint, borderWidth: 1, borderColor: p.border },
  shiftPin: { transform: [{ translateX: -6 }] },
  pinText: { color: p.secondary, fontSize: 15, fontWeight: '700' },
  donePin: { backgroundColor: p.success, borderColor: p.success },
  nextPin: { borderColor: p.accent },
  onPin: { color: p.onAccent },
  segment: { position: 'absolute', width: 3, left: 25, borderRadius: 2, backgroundColor: p.border },
  before: { top: 0, height: 29 },
  after: { top: 29, bottom: -space.md },
  bend: { transform: [{ translateX: -6 }] },
  segmentDone: { backgroundColor: p.accent },
  stopCard: { flex: 1, gap: space.sm, borderWidth: 1, borderColor: p.border, borderRadius: radius.lg,
    padding: space.md, backgroundColor: p.background },
  doneCard: { backgroundColor: p.tint, borderColor: p.success },
  doneLabel: { ...type.caption, color: p.success, fontWeight: '700' },
  nextCard: { borderColor: p.accent },
  eyebrow: { ...type.caption, color: p.accent, fontWeight: '700' },
  stopTitle: { ...type.body, color: p.ink, fontWeight: '700' },
  lesson: { gap: space.md },
}));
