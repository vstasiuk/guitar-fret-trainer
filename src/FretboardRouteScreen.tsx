import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fretboard } from './Fretboard';
import { FretboardRouteSettings } from './FretboardRouteSettings';
import { fretboardRoutes, routeFretSpan, routeTimeGoalMs, scoreFretboardRoute, suggestedFretboardRoute } from './fretboardRoutes';
import type { FretboardRoute, RoutePreferences, RouteStars } from './fretboardRoutes';
import { fretboardRouteLabel, fretboardRouteText } from './fretboardRouteText';
import { loadFretboardRouteStars, saveFretboardRouteStar } from './fretboardRouteStorage';
import { guitarPracticeTranslations } from './guitarPracticeTranslations';
import { GuitarPracticeScreenAwake } from './GuitarPracticeScreenAwake';
import { PathButton } from './LearningPathButton';
import { MotionPressable } from './MotionPressable';
import { formattedNote, samePosition, soundingNoteLabel, strings } from './music';
import type { Position, Settings } from './music';
import { StaffMeasures } from './StaffNote';
import { radius, space, type } from './design';
import { themedStyles } from './theme';
import { translations } from './translations';
import { useGuitarPractice } from './useGuitarPractice';
import { useQuestionTimer } from './useQuestionTimer';

export function FretboardRouteScreen({ settings, preferences, onPreferences, routeIndex, onSelect, play, stopPlayback }: {
  settings: Settings;
  preferences: RoutePreferences;
  onPreferences: (value: RoutePreferences) => void;
  routeIndex?: number;
  onSelect: (index?: number) => void;
  play: (pitch: number) => void;
  stopPlayback: () => Promise<void> | undefined;
}) {
  const styles = useStyles();
  const t = fretboardRouteText[settings.language];
  const common = translations[settings.language];
  const guitar = guitarPracticeTranslations[settings.language];
  const [stars, setStars] = useState<Awaited<ReturnType<typeof loadFretboardRouteStars>>>({});
  const [openSettings, setOpenSettings] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    loadFretboardRouteStars()
      .then(saved => { if (mounted.current) setStars(saved); })
      .catch(() => { if (mounted.current) setStorageError(true); });
    return () => { mounted.current = false; };
  }, []);

  function award(id: string, score: RouteStars) {
    setStorageError(false);
    void saveFretboardRouteStar(id, preferences.input, score)
      .then(saved => { if (mounted.current) setStars(saved); })
      .catch(() => { if (mounted.current) setStorageError(true); });
  }

  const route = routeIndex === undefined ? undefined : fretboardRoutes[routeIndex];
  const totalStars = fretboardRoutes.reduce((total, item) => total + (stars[item.id]?.[preferences.input] ?? 0), 0);
  const closeSettings = () => setOpenSettings(false);

  return <View style={styles.stack}>
    <View style={styles.toolbar}>
      <Text style={styles.muted}>{guitar[preferences.input]}</Text>
      <MotionPressable accessibilityRole="button" accessibilityLabel={common.practiceSettingsTitle}
        onPress={() => setOpenSettings(true)} style={styles.settingsButton}>
        <Text accessible={false} style={styles.settingsGlyph}>⚙︎</Text>
      </MotionPressable>
    </View>
    {storageError && <Text accessibilityLiveRegion="polite" style={styles.error}>{common.storageError}</Text>}
    {route && routeIndex !== undefined
      ? <RouteRound key={route.id + preferences.input} settings={settings} preferences={preferences}
        route={route} index={routeIndex} paused={openSettings} play={play} stopPlayback={stopPlayback}
        onAward={score => award(route.id, score)} onSelect={onSelect} />
      : <>
        <Text style={styles.body}>{t.intro}</Text>
        <Text style={styles.star}>{t.stars(totalStars, fretboardRoutes.length * 3)}</Text>
        {fretboardRoutes.map((item, index) => {
          const earned = stars[item.id]?.[preferences.input] ?? 0;
          const label = fretboardRouteLabel(settings.language, item.id, index + 1);
          return <MotionPressable key={item.id} accessibilityRole="button"
            accessibilityLabel={`${label}, ${t.stars(earned, 3)}`}
            onPress={() => onSelect(index)} style={styles.routeCard}>
            <Text style={[styles.heading, styles.routeLabel]}>{label}</Text>
            <Text accessible={false} style={earned ? styles.star : styles.muted}>
              {'★'.repeat(earned)}{'☆'.repeat(3 - earned)}
            </Text>
          </MotionPressable>;
        })}
      </>}
    {openSettings && <Modal animationType="fade" presentationStyle="fullScreen" onRequestClose={closeSettings}>
      <SafeAreaView style={styles.modal}>
        <ScrollView contentContainerStyle={styles.modalContent}>
          <Text accessibilityRole="header" style={styles.heading}>{common.practiceSettingsTitle}</Text>
          <FretboardRouteSettings language={settings.language} preferences={preferences} onChange={onPreferences} />
          <PathButton onPress={closeSettings}>{common.practiceSettingsDone}</PathButton>
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </View>;
}

function RouteRound({ settings, preferences, route, index, paused, play, stopPlayback, onAward, onSelect }: {
  settings: Settings;
  preferences: RoutePreferences;
  route: FretboardRoute;
  index: number;
  paused: boolean;
  play: (pitch: number) => void;
  stopPlayback: () => Promise<void> | undefined;
  onAward: (score: RouteStars) => void;
  onSelect: (index?: number) => void;
}) {
  const styles = useStyles();
  const t = fretboardRouteText[settings.language];
  const common = translations[settings.language];
  const guitarText = guitarPracticeTranslations[settings.language];
  const guitar = preferences.input === 'guitar';
  const [step, setStep] = useState(0);
  const currentStep = useRef(0);
  const path = useRef<Position[]>([]);
  const errors = useRef(0);
  const [wrong, setWrong] = useState(false);
  const [mistake, setMistake] = useState<Position>();
  const [suggested, setSuggested] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ score: RouteStars; elapsed: number; mistakes: number }>();
  const currentPitch = route.pitches[step];
  const solution = useMemo(() => suggestedFretboardRoute(route), [route]);
  const reviewed = guitar || suggested ? solution : path.current;
  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const boardSettings: Settings = { ...settings, notation, first: 0, last: 12, strings: strings.map(string => string.number) };
  const noteName = (pitch: number) => formattedNote(soundingNoteLabel(pitch, notation), settings.language, preferences.format);
  const recording = useGuitarPractice(guitar && !paused && !result, stopPlayback, pitch => submit(pitch));
  const elapsed = useQuestionTimer(solution, attempt, guitar,
    !paused && !result && step > 0 && (!guitar || recording.status === 'listening'));

  function submit(pitch: number, position?: Position) {
    const expected = route.pitches[currentStep.current];
    if (paused || expected === undefined) return;
    if (pitch !== expected) {
      errors.current += 1;
      setWrong(true);
      setMistake(position);
      return;
    }

    if (position) path.current.push(position);
    currentStep.current += 1;
    setStep(currentStep.current);
    setWrong(false);
    setMistake(undefined);
    if (currentStep.current === route.pitches.length) {
      const milliseconds = elapsed() ?? 0;
      const score = scoreFretboardRoute(route, preferences.input, path.current, errors.current, milliseconds);
      setResult({ score, elapsed: milliseconds, mistakes: errors.current });
      onAward(score);
    }
  }

  function select(position: Position) {
    play(position.pitch);
    submit(position.pitch, position);
  }

  function replay() {
    currentStep.current = 0;
    path.current = [];
    errors.current = 0;
    setStep(0);
    setMistake(undefined);
    setWrong(false);
    setSuggested(false);
    setResult(undefined);
    setAttempt(value => value + 1);
  }

  return <View style={styles.stack}>
    {guitar && !result && <GuitarPracticeScreenAwake />}
    <Text accessibilityRole="header" style={styles.heading}>
      {fretboardRouteLabel(settings.language, route.id, index + 1)}
    </Text>
    <Text style={styles.body}>{guitar ? t.guitarGoal : t.goal(route.maxFrets)}</Text>
    <Text style={styles.muted}>{t.timeGoal(routeTimeGoalMs(route) / 1000)}</Text>
    {preferences.format === 'staff'
      ? <StaffMeasures notes={solution.map((position, index) => ({ position, beats: 1, marked: index < step }))}
        meter="4/4" activeIndex={step} language={settings.language}
        spelling={notation === 'flat' ? 'flat' : 'sharp'}
        referenceLabel={route.pitches.map((pitch, index) =>
          `${index === step ? common.question(step + 1, route.pitches.length) + ' ' : ''}${soundingNoteLabel(pitch, notation)}`).join(', ')} />
      : <View style={styles.steps}>
        {route.pitches.map((pitch, index) => <View key={index} style={[styles.step,
          index === step && styles.currentStep, index < step && styles.doneStep]}>
          <Text style={[styles.stepText, index === step && styles.currentText]}>
            {index < step ? '✓ ' : ''}{noteName(pitch)}
          </Text>
        </View>)}
      </View>}

    {result ? <>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.heading}>{t.finished}</Text>
      <Text style={styles.star} accessibilityLabel={t.stars(result.score, 3)}>
        {'★'.repeat(result.score)}{'☆'.repeat(3 - result.score)}
      </Text>
      <Text style={styles.muted}>{t.time(new Intl.NumberFormat(settings.language, {
        maximumFractionDigits: 1,
      }).format(result.elapsed / 1000))}</Text>
      {guitar && <Text style={styles.muted}>{common.knowledgeCounts(route.pitches.length, result.mistakes)}</Text>}
      {guitar ? <Text style={styles.heading}>{t.suggested}</Text> : <View style={styles.steps}>
        <RouteChoice label={t.yours} selected={!suggested} onPress={() => setSuggested(false)} />
        <RouteChoice label={t.suggested} selected={suggested} onPress={() => setSuggested(true)} />
      </View>}
      <Text style={styles.muted}>{t.span(routeFretSpan(reviewed))}</Text>
      <Fretboard settings={boardSettings} example={reviewed}
        labelFor={position => reviewed.flatMap((item, stepIndex) => samePosition(item, position) ? [stepIndex + 1] : []).join('·')} />
      <View style={styles.steps}>
        {reviewed.map((position, stepIndex) => <Text key={stepIndex} style={styles.position}>
          {stepIndex + 1}. {common.fretPosition(position.string, position.fret)}
        </Text>)}
      </View>
      {index + 1 < fretboardRoutes.length && <PathButton onPress={() => onSelect(index + 1)}>{t.next}</PathButton>}
      <PathButton secondary onPress={replay}>{t.replay}</PathButton>
      <PathButton secondary onPress={() => onSelect()}>{t.routes}</PathButton>
    </> : <>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.heading}>
        {preferences.format === 'staff' ? common.question(step + 1, route.pitches.length)
          : `${guitar ? guitarText.prompt : t.target} ${noteName(currentPitch)}`}
      </Text>
      {guitar ? <>
        <Text accessibilityLiveRegion="polite" style={styles.muted}>{guitarText[recording.status]}</Text>
        {recording.status === 'error' && <PathButton secondary onPress={recording.retry}>{guitarText.retry}</PathButton>}
      </> : <Fretboard settings={boardSettings} found={path.current} tapped={mistake} onSelect={select} />}
      {wrong && <Text accessibilityLiveRegion="polite" style={styles.error}>{guitar ? guitarText.wrong : t.wrong}</Text>}
    </>}
  </View>;
}

function RouteChoice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const styles = useStyles();
  return <MotionPressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[styles.step, styles.switch, selected && styles.currentStep]}>
    <Text style={[styles.stepText, selected && styles.currentText]}>{label}</Text>
  </MotionPressable>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  stack: { gap: space.md },
  modal: { flex: 1, backgroundColor: palette.background },
  modalContent: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 690, alignSelf: 'center' },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  settingsButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.pill, backgroundColor: palette.tint },
  settingsGlyph: { color: palette.accent, fontSize: 23 },
  body: { ...type.body, color: palette.ink },
  muted: { ...type.caption, color: palette.secondary },
  heading: { ...type.heading, color: palette.ink },
  error: { ...type.body, color: palette.error },
  star: { ...type.body, color: palette.warning, fontWeight: '700' },
  routeCard: { minHeight: 54, padding: space.md, borderRadius: radius.md, backgroundColor: palette.surface,
    borderWidth: 1, borderColor: palette.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  routeLabel: { flexShrink: 1 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  step: { borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface,
    paddingVertical: space.xs, paddingHorizontal: space.sm, borderRadius: radius.sm },
  switch: { minHeight: 44, justifyContent: 'center' },
  position: { ...type.caption, color: palette.secondary, padding: space.xs },
  stepText: { ...type.caption, color: palette.ink, fontWeight: '700' },
  currentStep: { backgroundColor: palette.accent, borderColor: palette.accent },
  currentText: { color: palette.onAccent },
  doneStep: { backgroundColor: palette.tint },
}));
