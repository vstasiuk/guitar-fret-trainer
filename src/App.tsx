import { FullAccessInvitation, FullAccessOffer } from './FullAccessOffer';
import { advancedTheory, practiceSettingsForAccess, starterLastFret, starterSteps } from './fullAccessContent';
import { fullAccessText } from './fullAccessText';
import { useFullAccess } from './useFullAccess';
import { CapoScreen } from './CapoScreen';
import { capoText } from './capoTranslations';
import type { FifthsSelection, NamedChord } from './fifths';
import { fifthsText } from './fifthsTranslations';
import { seventhText } from './seventhTranslations';
import { HarmonyScreen, initialHarmonyLookup } from './HarmonyScreen';
import type { HarmonyTab } from './HarmonyScreen';
import { cagedText } from './cagedTranslations';
import { harmonyText } from './harmonyTranslations';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessibilityInfo, Alert, Animated, AppState, BackHandler, Modal, Platform, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ComponentRef, ReactNode } from 'react';

import { expo as appConfig } from '../app.json';
import { version } from '../package.json';
import { openReviewPage, recordFinishedExercise } from './storeReview';
import { openStorePage } from './storeLinks';
import { fretboardKnowledge, practiceDay, practiceResult, practiceStreak, practiceWeek, weakPractice } from './practiceHistory';
import type { PracticeEntry, WeakPractice } from './practiceHistory';
import { loadLearnedPositions, loadPractice, savePractice, setLearnedPosition } from './practiceStorage';
import { useStoreUpdates } from './useStoreUpdates';
import { Fretboard, knowledgeSymbols } from './Fretboard';
import { radius, space, type } from './design';
import { SectionMotionProvider, useAnimateSection } from './sectionMotion';
import { MotionPressable } from './MotionPressable';
import { ScreenBackButton } from './ScreenBackButton';
import { ThemeProvider, themedStyles, useTheme } from './theme';
import { ChordsScreen } from './ChordsScreen';
import { ChordPracticeScreen } from './ChordPracticeScreen';
import { FretboardRouteScreen } from './FretboardRouteScreen';
import { fretboardRouteText } from './fretboardRouteText';
import { FretboardRouteSettings } from './FretboardRouteSettings';
import { defaultRoutePreferences } from './fretboardRoutes';
import type { RoutePreferences } from './fretboardRoutes';
import { loadRoutePreferences, saveRoutePreferences } from './fretboardRouteStorage';
import { chordPracticeTranslations } from './chordPracticeTranslations';
import { chordTranslations } from './chordTranslations';
import { PracticeHome, PracticeTabs } from './PracticeHome';
import { TheoryHome } from './TheoryHome';
import { LearningPathScreen } from './LearningPathScreen';
import { libraryWorkTitle, MelodyLibraryScreen, melodyLibraryText } from './MelodyLibraryScreen';
import type { MelodySelection } from './MelodyLibraryScreen';
import { learningPathText } from './learningPathTranslations';
import type { LearningStep } from './learningPath';
import { useLearningProgress } from './useLearningProgress';
import { hasFretboardOrientation, setFretboardLandscape } from './fretboardOrientation';
import { practiceChoiceLayout, practiceChoiceGap } from './practiceSettingsLayout';
import { compactFretboardMinHeight, noteAnswerGrid, shouldSuggestLandscape } from './fretboardLayout';
import { adjacentTheoryTopic, examples, isExpandedTheoryTopic, restoreTheoryTopic, theoryGroups, theoryLesson, theoryTopics } from './theory';
import type { FretboardTheoryTopic, TheoryTopic } from './theory';
import { expandedLabels } from './expandedTheory';
import { ExpandedTheoryGuide } from './ExpandedTheoryGuide';
import { FingerNotationGuide, FingerNotationQuiz } from './FingerNotation';
import { fingerNotationText, fingerQuestions } from './fingerNotationContent';
import { gradeTheoryAnswer, makeIntervalPracticeQuestions, theoryPracticeText, theoryQuestions } from './theoryPractice';
import { IntervalIdentificationButton } from './IntervalIdentification';
import { IntervalTheoryGuide } from './IntervalTheoryGuide';
import { StaffClefExamples, StaffNote } from './StaffNote';
import { clefTheoryText } from './clefTheory';
import {
  availablePositions, chromaticNotes, defaults, exerciseAnswerDisplay, formattedNote, frets, getFindPromptDisplay, getNameAnswerFormat, isFindStaffVisible, localizedNoteName,
  makeQuestions, matchesFindPosition, naturalNotes, noteColor, noteFormats, noteLabel, positionKey, preferredLanguage, readSettings, samePosition, selectNotePosition, showNoteNames, soundingNoteLabel, strings,
} from './music';
import type { Exercise, Language, NoteFormat, Position, Settings } from './music';
import { staffPlacement } from './staff';
import { MetronomeScreen } from './MetronomeScreen';
import { metronomeTranslations } from './metronomeTranslations';
import { TunerScreen } from './TunerScreen';
import { guitarPracticeTranslations } from './guitarPracticeTranslations';
import { useQuestionAutoAdvance } from './useQuestionAutoAdvance';
import { useGuitarPractice } from './useGuitarPractice';
import { GuitarPracticeScreenAwake } from './GuitarPracticeScreenAwake';
import { useQuestionTimer } from './useQuestionTimer';
import { ProgressBackupSettings } from './ProgressBackupSettings';
import { autoAdvanceAnswer, createSession, finishQuestion, switchFindInput, updateFindSearchDisplay, updateSessionFretboard } from './practiceSession';
import type { Session } from './practiceSession';
import { tunerTranslations } from './tunerTranslations';
import { themeTranslations } from './themeTranslations';
import { translations } from './translations';
import { usePracticeReminders } from './usePracticeReminders';
import { ReminderSettings, ReminderInvitation } from './ReminderSettings';
import { ShareAppSettings } from './ShareAppSettings';
import { CollapsibleSettingsGroup, SettingsGroup, SettingsChevron, SettingsDivider, SettingsLabel, SettingsSwitch, SettingsRow, SettingsSegments, useSettingsStyles } from './settingsUI';

const guitarAudio = requireOptionalNativeModule<{
  play(pitch: number): Promise<void>;
  playReference?(pitch: number): Promise<void>;
  playChord?(pitches: number[], arpeggio: boolean): Promise<void>;
  stop(): Promise<void>;
}>('GuitarAudio');

const theoryAudio = guitarAudio ? {
  play: (pitch: number) => guitarAudio.playReference?.(pitch) ?? guitarAudio.play(pitch),
  playChord: guitarAudio.playChord ? (pitches: number[], arpeggio: boolean) => guitarAudio.playChord!(pitches, arpeggio) : undefined,
  stop: () => guitarAudio.stop(),
} : undefined;

function stopNotePlayback() {
  return guitarAudio?.stop();
}

const playLearningReference = guitarAudio
  ? (pitch: number) => guitarAudio.playReference?.(pitch) ?? guitarAudio.play(pitch)
  : undefined;

function playLearningNote(pitch: number) {
  void playLearningReference?.(pitch).catch(error => console.warn('Could not play learning note', error));
}

function playNote(pitch: number, enabled: boolean) {
  if (enabled) {
    void guitarAudio?.play(pitch).catch((error) => console.warn('Could not play guitar audio', error));
  }
}

const settingsKey = 'practice-settings.v1';
const languages = [
  { value: 'uk', label: 'Українська' },
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
  { value: 'es', label: 'Español' },
] as const;
const notationChoices = ['sharp', 'flat', 'both'] as const;
const screenBackLabels = { uk: 'Назад', en: 'Back', de: 'Zurück', fr: 'Retour', es: 'Atrás' };

type Page = 'home' | 'settings' | 'map' | 'quiz' | 'result' | 'theory-hub' | 'theory' | 'theory-practice'
  | 'capo' | 'harmony' | 'learning-path' | 'melody-library' | 'history' | 'tuner' | 'metronome' | 'chords' | 'chord-practice'
  | 'fretboard-route' | 'guitar-setup' | 'guitar-tuning';

function Button({ children, onPress, secondary, disabled, selected }: {
  children: ReactNode;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  selected?: boolean;
}) {
  const styles = useStyles();
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, secondary && styles.secondaryButton, pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{children}</Text>
    </MotionPressable>
  );
}

function AnswerChoices({ gap, columns, cardWidth, children }: {
  gap: number; columns: number; cardWidth: number; children: ReactNode[];
}) {
  const styles = useStyles();
  return <View style={{ gap }}>
    {Array.from({ length: Math.ceil(children.length / columns) }, (_, row) => (
      <View key={row} style={[styles.noteChoiceRow, { gap }]}>
        {children.slice(row * columns, (row + 1) * columns).map((child, index) => (
          <View key={index} style={{ width: cardWidth }}>{child}</View>
        ))}
      </View>
    ))}
  </View>;
}

function Choice({ label, selected, onPress, color, gridWidth, noteTile }: {
  label: string; selected: boolean; onPress: () => void; color?: string; gridWidth?: number;
  noteTile?: { caption?: string; accessibilityLabel: string; minHeight: number };
}) {
  const styles = useStyles();
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={noteTile?.accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice, selected && styles.choiceSelected,
        color && { backgroundColor: color, borderColor: color },
        gridWidth !== undefined && [styles.settingsGridChoice, { width: gridWidth }],
        noteTile && [styles.noteChoiceTile, { minHeight: noteTile.minHeight }],
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.choiceText, noteTile && styles.noteChoiceLabel, gridWidth !== undefined && styles.settingsGridChoiceText, selected && styles.choiceTextLight, color && styles.noteColorText]}>
        {label}
      </Text>
      {noteTile?.caption && <Text style={[styles.choiceText, styles.noteChoiceCaption, color && styles.noteColorText]}>
        {noteTile.caption}
      </Text>}
    </MotionPressable>
  );
}

function GeneralSettings({ settings, update, openPracticeSettings }: {
  settings: Settings;
  update: (value: Settings) => void;
  openPracticeSettings: () => void;
}) {
  const styles = useStyles();
  const ui = useSettingsStyles();
  const text = translations[settings.language];
  const [languageExpanded, setLanguageExpanded] = useState(false);
  const animateSection = useAnimateSection();
  const currentLanguage = languages.find(item => item.value === settings.language)?.label;
  return <SettingsGroup title={text.settingsGeneral}>
      <SettingsRow icon="A" label={text.language} value={currentLanguage} expanded={languageExpanded} onPress={() => {
        animateSection();
        setLanguageExpanded(value => !value);
      }} />
      {languageExpanded && <View>{languages.map(({ value, label }) => (
        <MotionPressable key={value} accessibilityRole="radio" accessibilityState={{ checked: settings.language === value }} onPress={() => { update({ ...settings, language: value }); setLanguageExpanded(false); }} style={styles.languageOption}>
          <Text style={ui.label}>{label}</Text><Text style={styles.languageCheck}>{settings.language === value ? '✓' : '○'}</Text>
        </MotionPressable>
      ))}</View>}
      <SettingsDivider />
      <SettingsRow icon="♫" label={text.practiceSettingsTitle} onPress={openPracticeSettings} />
    </SettingsGroup>;
}

function PracticeChoiceGrid<T>({ items, kind, render }: {
  items: readonly T[]; kind: 'strings' | 'frets'; render: (item: T, width: number) => ReactNode;
}) {
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const layout = practiceChoiceLayout(width, fontScale, kind);
  let offset = 0;
  return <View style={styles.settingsGrid} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
    {width > 0 && layout.rows.map((count, row) => {
      const group = items.slice(offset, offset + count);
      offset += count;
      return <View key={row} style={styles.settingsGridRow}>
        {group.map(item => render(item, layout.cellWidth))}
      </View>;
    })}
  </View>;
}

function NoteFormatSettings({ language, title, format, staffVisible, onChange, onStaffChange }: {
  language: Language; title: string; format: NoteFormat; staffVisible: boolean;
  onChange: (format: NoteFormat) => void; onStaffChange: (visible: boolean) => void;
}) {
  const ui = useSettingsStyles();
  const text = translations[language];
  return <>
    <SettingsLabel icon="♪" label={title} />
    <SettingsSegments vertical options={noteFormats.map(value => ({ value, label: text.noteFormats[value] }))}
      value={format} onChange={onChange} />
    {format === 'staff' ? <Text style={ui.muted}>{text.staffHint}</Text> : (
      <SettingsSwitch icon="♫" label={text.showExerciseStaff} value={staffVisible} onChange={onStaffChange} />
    )}
  </>;
}

function NameNoteSettings({ settings, update }: { settings: Settings; update: (value: Settings) => void }) {
  return <NoteFormatSettings language={settings.language} title={translations[settings.language].nameAnswerSettings}
    format={getNameAnswerFormat(settings)} staffVisible={settings.nameStaff ?? false}
    onChange={nameAnswerFormat => update({ ...settings, nameAnswerFormat })}
    onStaffChange={nameStaff => update({ ...settings, nameStaff })} />;
}

function FindPromptSettings({ settings, guitar, onChange, onStaffChange }: {
  settings: Settings; guitar: boolean; onChange: (format: NoteFormat) => void; onStaffChange: (visible: boolean) => void;
}) {
  return <NoteFormatSettings language={settings.language} title={translations[settings.language].findPromptSettings}
    format={getFindPromptDisplay(settings)} staffVisible={isFindStaffVisible(settings, guitar)}
    onChange={onChange} onStaffChange={onStaffChange} />;
}

function NoteSoundSettings({ settings, update }: { settings: Settings; update: (value: Settings) => void }) {
  const text = translations[settings.language];
  return <SettingsSwitch icon="♪" label={text.noteSound} value={settings.noteSound} onChange={noteSound => {
    update({ ...settings, noteSound });
    if (!noteSound) void stopNotePlayback()?.catch(error => console.warn('Could not stop guitar audio', error));
  }} />;
}

function AutoAdvanceSettings({ settings, update, guitar = false }: {
  settings: Settings;
  update: (settings: Settings) => void;
  guitar?: boolean;
}) {
  const text = guitarPracticeTranslations[settings.language];
  const key = guitar ? 'guitarAutoAdvance' : 'touchAutoAdvance';
  return <SettingsSwitch icon="→" label={guitar ? text.autoAdvance : text.touchAutoAdvance} value={settings[key]}
    onChange={value => update({ ...settings, [key]: value })} />;
}

type PracticeSettingsSection = 'overview' | 'name' | 'find' | 'fretboard';

function PracticeSettings({ settings, update, section, activeGuitar, fullAccess }: {
  settings: Settings;
  update: (value: Settings) => void;
  section: PracticeSettingsSection;
  activeGuitar?: boolean;
  fullAccess: boolean;
}) {
  const styles = useStyles();
  const text = translations[settings.language];
  const guitar = guitarPracticeTranslations[settings.language];
  const practiceFrets = fullAccess ? frets : frets.filter(fret => fret <= starterLastFret);
  const useGuitarInput = activeGuitar ?? (settings.findMode === 'string' && settings.findInput === 'guitar');
  return <>
    <CollapsibleSettingsGroup title={text.settingsLearning} icon="♫" initiallyExpanded={false}>
      {fullAccess && <>
        <SettingsLabel icon="◇" label={text.mode} />
        <SettingsSegments options={[{ value: 'basic', label: text.modes.basic }, { value: 'advanced', label: text.modes.advanced }]} value={settings.mode} onChange={mode => update({ ...settings, mode })} />
        {settings.mode === 'advanced' && <>
          <SettingsDivider />
          <SettingsLabel icon="♯" label={text.notationHeading} />
          <SettingsSegments options={notationChoices.map(value => ({ value, label: text.notation[value] }))} value={settings.notation} onChange={notation => update({ ...settings, notation })} />
        </>}
        <SettingsDivider />
      </>}
      <SettingsSwitch icon="◉" label={text.noteColors} value={settings.noteColors} onChange={noteColors => update({ ...settings, noteColors })} />
      <SettingsDivider />
      <NoteSoundSettings settings={settings} update={update} />
    </CollapsibleSettingsGroup>
    <CollapsibleSettingsGroup title={text.exercises.name} icon="♪" initiallyExpanded={section === 'name'}
      summary={text.noteFormats[getNameAnswerFormat(settings)]}>
      <NameNoteSettings settings={settings} update={update} />
      <SettingsDivider />
      <AutoAdvanceSettings settings={settings} update={update} />
    </CollapsibleSettingsGroup>
    <CollapsibleSettingsGroup title={text.exercises.find} icon="◎" initiallyExpanded={section === 'find'}
      summary={settings.findMode === 'string' ? text.findOnString : text.findAll}>
      <SettingsSegments options={[{ value: 'string', label: text.findOnString }, { value: 'all', label: text.findAll }]} value={settings.findMode} onChange={findMode => update({ ...settings, findMode })} />
      {settings.findMode === 'string' && <>
        <SettingsDivider />
        <SettingsLabel icon="♪" label={guitar.input} />
        <SettingsSegments options={[{ value: 'touch', label: guitar.touch }, { value: 'guitar', label: guitar.guitar }]}
          value={settings.findInput} onChange={findInput => update({ ...settings, findInput })} />
      </>}
      <SettingsDivider />
      <FindPromptSettings settings={settings} onChange={findPromptDisplay => update({ ...settings, findPromptDisplay })}
        guitar={useGuitarInput}
        onStaffChange={visible => update(useGuitarInput
          ? { ...settings, guitarStaff: visible } : { ...settings, touchFindStaff: visible })} />
      <SettingsDivider />
      <AutoAdvanceSettings settings={settings} update={update} />
      {(settings.findMode === 'string' || activeGuitar) && <AutoAdvanceSettings settings={settings} update={update} guitar />}
    </CollapsibleSettingsGroup>
    <CollapsibleSettingsGroup title={text.settingsFretboard} icon="≡" initiallyExpanded={section === 'fretboard'}>
      <SettingsLabel icon="≡" label={text.strings} />
      <PracticeChoiceGrid items={strings} kind="strings" render={({ name, number }, width) => {
          const selected = settings.strings.includes(number);
          return (
            <Choice key={number} label={`${number} ${name}`} gridWidth={width} selected={selected} onPress={() => {
              if (selected && settings.strings.length === 1) return;
              const next = selected
                ? settings.strings.filter((item) => item !== number)
                : [...settings.strings, number].sort((a, b) => a - b);
              update({ ...settings, strings: next });
            }} />
          );
        }} />
      <SettingsLabel icon="↦" label={text.firstFret} />
      <PracticeChoiceGrid items={practiceFrets} kind="frets" render={(fret, width) => (
          <Choice key={fret} label={String(fret)} gridWidth={width} selected={settings.first === fret}
            onPress={() => update({ ...settings, first: fret, last: Math.max(fret, settings.last) })} />
        )} />
      <SettingsLabel icon="↤" label={text.lastFret} />
      <PracticeChoiceGrid items={practiceFrets} kind="frets" render={(fret, width) => (
          <Choice key={fret} label={String(fret)} gridWidth={width} selected={settings.last === fret}
            onPress={() => update({ ...settings, first: Math.min(fret, settings.first), last: fret })} />
        )} />
      <Text style={styles.muted}>{text.openStringHint}</Text>
    </CollapsibleSettingsGroup>
  </>;
}

function FretboardMap({ settings, wide, learned, learnedSaving, onMarkLearned }: {
  settings: Settings;
  wide: boolean;
  learned?: ReadonlySet<string>;
  learnedSaving: boolean;
  onMarkLearned: (position: Position) => void;
}) {
  const styles = useStyles();
  const [position, setPosition] = useState<Position>();
  const text = translations[settings.language];
  function selectPosition(next: Position) {
    setPosition(next);
    playNote(next.pitch, settings.noteSound);
  }

  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const placement = position && staffPlacement(position.pitch, notation === 'flat' ? 'flat' : 'sharp');
  const marked = !!(position && learned?.has(positionKey(position)));

  return (
    <>
      {!wide && <Text style={styles.muted}>{text.mapRange}</Text>}
      <View style={wide ? styles.wideBoardRow : undefined}>
        <Fretboard settings={settings} map wide={wide} tapped={position} onSelect={selectPosition} />
      </View>
      {position && placement && (
        <View style={styles.mapNote}>
          <StaffNote placement={placement} compact={wide}
            label={`${text.staff}, ${showNoteNames(placement.label, settings.language)}`} />
          <View style={styles.mapNoteDetails} accessibilityLiveRegion="polite">
            <Text style={styles.heading}>
              {formattedNote(soundingNoteLabel(position.pitch, notation), settings.language, 'both')}
            </Text>
            <Text style={styles.muted}>{text.fretPosition(position.string, position.fret)}</Text>
            {marked && <Text style={styles.mapLearnedStatus}>✓ {text.knowledgeStatus.known}</Text>}
          </View>
        </View>
      )}
      {position && <Button secondary={marked} disabled={!learned || learnedSaving}
        onPress={() => onMarkLearned(position)}>{marked ? text.returnToLearning : text.markLearned}</Button>}
      {!wide && <Text style={styles.muted}>{text.mapHint}</Text>}
    </>
  );
}

function ExerciseInput({ language, guitar, vertical, onChange }: {
  language: Settings['language']; guitar: boolean; vertical: boolean; onChange: (guitar: boolean) => void;
}) {
  const text = guitarPracticeTranslations[language];
  return <SettingsSegments vertical={vertical} options={[
    { value: 'touch', label: text.touch }, { value: 'guitar', label: text.guitar },
  ]} value={guitar ? 'guitar' : 'touch'} onChange={value => onChange(value === 'guitar')} />;
}

function ExerciseProgress({ completed, total }: { completed: number; total: number }) {
  const styles = useStyles();
  return <View style={styles.track}>
    <View style={[styles.fill, { width: `${100 * completed / total}%` }]} />
  </View>;
}

function isExerciseStaffVisible(settings: Settings, guitar: boolean) {
  return guitar ? settings.guitarStaff : settings.touchFindStaff ?? (settings.noteDisplay === 'staff');
}

function ExerciseStaffToggle({ language, visible, onChange }: {
  language: Language; visible: boolean; onChange: (visible: boolean) => void;
}) {
  const styles = useStyles();
  const text = guitarPracticeTranslations[language];
  return <MotionPressable accessibilityRole="button" accessibilityLabel={visible ? text.hideStaff : text.showStaff}
    onPress={() => onChange(!visible)}
    style={({ pressed }) => [styles.rotateButton, visible && styles.staffToggleOn, pressed && styles.pressed]}>
    <View accessible={false} style={styles.staffToggleIcon}>
      <Text allowFontScaling={false} style={[styles.staffToggleNote, visible && styles.staffToggleNoteOn]}>♪</Text>
      {visible && <View style={styles.staffToggleSlash} />}
    </View>
  </MotionPressable>;
}

function ExerciseStaff({ placement, label, visible }: {
  placement: ReturnType<typeof staffPlacement>; label: string; visible: boolean;
}) {
  const styles = useStyles();
  return <View style={[styles.findStaff, !visible && styles.hiddenFindStaff]} accessibilityElementsHidden={!visible}
    importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}>
    <StaffNote placement={placement} label={label} />
  </View>;
}

function ExerciseStringCue({ label, string }: { label: string; string: Position['string'] }) {
  const styles = useStyles();
  return <View style={styles.stringCue} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Text style={styles.stringCueLabel}>{label} <Text style={styles.stringCueNumber}>{string}</Text></Text>
  </View>;
}

function GuitarAnswerFeedback({ label }: { label: string }) {
  const styles = useStyles();
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let mounted = true;
    let preferenceChanged = false;
    let animation: Animated.CompositeAnimation | undefined;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', enabled => {
      preferenceChanged = true;
      if (enabled) {
        animation?.stop();
        scale.setValue(1);
      }
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (!mounted || preferenceChanged || enabled) return;
      animation = Animated.sequence([
        Animated.timing(scale, { toValue: 1.25, duration: 130, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 170, useNativeDriver: true }),
      ]);
      animation.start();
    }).catch(() => {});
    return () => {
      mounted = false;
      subscription.remove();
      animation?.stop();
    };
  }, [scale]);

  return <View style={styles.guitarFeedbackRow}>
    <Animated.Text accessible={false} accessibilityElementsHidden importantForAccessibility="no"
      style={[styles.feedback, { transform: [{ scale }] }]}>✓</Animated.Text>
    <Text accessibilityLiveRegion="polite" style={[styles.feedback, styles.guitarFeedbackLabel]}>{label}</Text>
  </View>;
}

function TheoryPractice({ settings, wide, topic, orientationButton, orientationError, onClose, onUpdate }: {
  settings: Settings; wide: boolean; topic: FretboardTheoryTopic; orientationButton: ReactNode; orientationError: ReactNode;
  onClose: () => void; onUpdate: (settings: Settings) => void;
}) {
  const styles = useStyles();
  const text = translations[settings.language];
  const practiceText = theoryPracticeText[settings.language];
  const guitarText = guitarPracticeTranslations[settings.language];
  const [questions, setQuestions] = useState(() =>
    topic === 'intervals' ? makeIntervalPracticeQuestions() : theoryQuestions[topic]);
  const [guitar, setGuitar] = useState(false);
  const [progress, setProgress] = useState<{
    index: number;
    firstTry: number;
    mistake?: Position | true;
    solvedBy?: 'touch' | 'guitar';
    hint?: boolean;
  }>({ index: 0, firstTry: 0 });
  const { index, firstTry, mistake, solvedBy, hint } = progress;
  const question = questions[index];
  const autoAdvance = guitar && solvedBy === 'guitar' && settings.guitarAutoAdvance;
  useQuestionAutoAdvance(autoAdvance ? question : undefined, advance);
  const guitarPractice = useGuitarPractice(guitar && !!question, () => guitarAudio?.stop(), pitch => {
    if (guitar) submit(pitch);
  });
  if (!question) return <ScrollView contentContainerStyle={wide ? styles.wideScroll : styles.exerciseScroll}>
    <View style={styles.content}>
      <ScreenBackButton label={practiceText.back} onPress={onClose} />
      <View style={styles.result}>
        <Text style={styles.score}>{firstTry} / {questions.length}</Text>
        <Text style={styles.muted}>{text.firstTry}</Text>
      </View>
      <Button onPress={() => {
        if (topic === 'intervals') setQuestions(makeIntervalPracticeQuestions(questions));
        setProgress({ index: 0, firstTry: 0 });
      }}>{text.newExercise}</Button>
    </View>
  </ScrollView>;

  const { kind, target } = question;
  const source = 'source' in question ? question.source : undefined;
  const notation = topic === 'minor' || topic === 'intervals' ? 'flat' : settings.notation;
  const staffEnabled = isExerciseStaffVisible(settings, guitar);
  const staffPitch = !solvedBy && !hint && source ? source.pitch : target.pitch;
  const spelling = notation === 'flat' || (notation === 'both' && index % 2 === 1) ? 'flat' : 'sharp';
  const placement = staffPlacement(staffPitch, spelling);
  const namedTarget = showNoteNames(noteLabel(target.note, notation), settings.language);
  const prompt = kind === 'note' ? text.findPrompt(namedTarget, target.string)
    : kind === 'written' ? practiceText.written(staffEnabled ? undefined : showNoteNames(placement.label, settings.language), target.string)
    : kind === 'interval' ? practiceText.interval(target.pitch - question.source.pitch, target.string)
    : kind === 'degree' ? practiceText.degree(question.degree, target.string) : practiceText[kind](target.string);
  const visibleQuestions = topic === 'intervals' ? [question] : questions;
  const fretsShown = visibleQuestions.flatMap(item => 'source' in item ? [item.source.fret, item.target.fret] : [item.target.fret]);
  const boardSettings: Settings = { ...settings, mode: 'advanced', notation, noteColors: false,
    first: Math.max(0, Math.min(...fretsShown) - 1), last: Math.min(12, Math.max(...fretsShown) + 1),
    strings: strings.map(string => string.number) };
  const notationCue = <>
    <ExerciseStringCue label={text.stringLabel} string={target.string} />
    {(staffEnabled || wide) && <ExerciseStaff placement={placement} visible={staffEnabled}
      label={showNoteNames(guitar ? soundingNoteLabel(staffPitch, notation) : placement.label, settings.language)} />}
  </>;
  function submit(answer: Position | number) {
    if (!question) return;
    const correct = gradeTheoryAnswer(question, answer);
    if (correct === undefined) return;
    const heard = typeof answer === 'number';
    setProgress(current => {
      if (current.index !== index || current.solvedBy) return current;
      if (!correct) return { ...current, mistake: heard ? true : answer };
      return { ...current, solvedBy: heard ? 'guitar' : 'touch', mistake: undefined,
        firstTry: current.firstTry + Number(!current.mistake) };
    });
  }

  function advance() {
    setProgress(current => current.index === index ? { index: index + 1, firstTry: current.firstTry } : current);
  }

  const inputChoice = <ExerciseInput language={settings.language} guitar={guitar} vertical={wide} onChange={setGuitar} />;
  const guitarStatus = guitar && !solvedBy && <>
    <Text accessibilityLiveRegion="polite" style={styles.muted}>{guitarText[guitarPractice.status]}</Text>
    {guitarPractice.status === 'listening' && <Text style={styles.muted}>{practiceText.guitarHint}</Text>}
    {(guitarPractice.status === 'error' || guitarPractice.status === 'denied') && (
      <Button secondary onPress={guitarPractice.retry}>{guitarText.retry}</Button>
    )}
  </>;
  const visibleMistake = guitar ? mistake === true : typeof mistake === 'object';
  const feedback = solvedBy ? <>
      {solvedBy === 'guitar' ? <GuitarAnswerFeedback label={text.correct(showNoteNames(soundingNoteLabel(target.pitch, notation), settings.language))} />
        : <Text accessibilityLiveRegion="polite" style={styles.feedback}>{text.correct(namedTarget)}</Text>}
      {!autoAdvance && <Button onPress={advance}>
        {index + 1 === questions.length ? text.showResults : text.next}
      </Button>}
    </> : (visibleMistake || hint) && <>
      <Text accessibilityLiveRegion="polite" style={hint ? styles.muted : styles.incorrect}>
        {hint ? text.correctAnswer(text.answerOnString(namedTarget, target.string))
          : guitar ? guitarText.wrong : text.tryAgain}
      </Text>
      <View style={[styles.actionRow, wide && styles.wideFindActionRow]}>
        <Button secondary onPress={advance}>{text.skip}</Button>
        {!hint && <View style={styles.hintAction}>
          <Button onPress={() => setProgress(current => current.index === index ? { ...current, hint: true } : current)}>{text.hint}</Button>
        </View>}
      </View>
    </>;
  const found = solvedBy === 'guitar' ? availablePositions(boardSettings).filter(position => position.pitch === target.pitch)
    : solvedBy === 'touch' || hint ? [target] : undefined;
  return <>
    {guitar && <GuitarPracticeScreenAwake />}
    <ScrollView key={index} style={styles.quizScroll} contentContainerStyle={wide ? styles.wideScroll : styles.exerciseScroll}>
      <View style={[styles.content, wide ? styles.wideContent : styles.quizContent]}>
        <View style={styles.quizHeader}>
          <ScreenBackButton label={practiceText.back} onPress={onClose} />
          {wide && <Text accessibilityRole="header" style={styles.widePrompt}>{prompt}</Text>}
          <Text style={[styles.muted, styles.questionCount, wide && styles.wideQuestionCount]}>{text.question(index + 1, questions.length)}</Text>
          <ExerciseStaffToggle language={settings.language} visible={staffEnabled}
            onChange={visible => onUpdate(guitar ? { ...settings, guitarStaff: visible } : { ...settings, touchFindStaff: visible })} />
          {orientationButton}
        </View>
        <ExerciseProgress completed={index + Number(!!solvedBy)} total={questions.length} />
        {!wide && <>{inputChoice}<Text accessibilityRole="header" style={styles.prompt}>{prompt}</Text>{notationCue}{guitarStatus}</>}
        {orientationError}
        {!wide && topic === 'intervals' && boardSettings.last - boardSettings.first > 5 &&
          <Text style={styles.muted}>{text.scrollHint}</Text>}
        <View style={wide ? styles.wideBoardRow : undefined}>
          {wide && <View style={styles.wideFindControls}>{inputChoice}{notationCue}{guitarStatus}{feedback}</View>}
          <Fretboard settings={boardSettings} wide={wide} reference={source}
            tapped={!guitar && typeof mistake === 'object' ? mistake : undefined} found={found}
            focusFret={found?.length && (solvedBy === 'guitar' || hint) ? Math.min(...found.map(({ fret }) => fret)) : undefined}
            onSelect={guitar || solvedBy ? undefined : position => {
              playNote(position.pitch, settings.noteSound);
              submit(position);
            }} />
        </View>
      </View>
    </ScrollView>
    {!wide && feedback && <View style={styles.footer}>
      <ScrollView bounces={false} contentContainerStyle={styles.footerInset}>
        <View style={styles.content}>{feedback}</View>
      </ScrollView>
    </View>}
  </>;
}

function TheoryGuide({ settings, fullAccess, wide, topic, showIndex, onTopicChange, onPractice, openTool, boardHeight, fifthsSelection, onFifthsSelect, openFifthsPractice, openPentatonicPractice }: {
  settings: Settings; fullAccess: boolean; wide: boolean; topic: TheoryTopic; showIndex: boolean; onTopicChange: (topic: TheoryTopic) => void;
  onPractice: () => void; openTool: (tool: 'tuner' | 'metronome' | 'capo') => void; boardHeight: number;
  fifthsSelection: FifthsSelection; onFifthsSelect: (selection: FifthsSelection) => void;
  openFifthsPractice: (chords: readonly NamedChord[]) => void;
  openPentatonicPractice: () => void;
}) {
  const styles = useStyles();
  const ui = useSettingsStyles();
  const [expanded, setExpanded] = useState(showIndex);
  const [selected, setSelected] = useState<Position>();
  const text = translations[settings.language];
  const labels = expandedLabels[settings.language];
  const content = theoryLesson(settings.language, topic);
  const isExpanded = isExpandedTheoryTopic(topic);
  const positions = isExpanded || topic === 'fingers' ? undefined : examples[topic];
  const fretsShown = positions?.map((position) => position.fret);
  const spellFlats = topic === 'minor' || topic === 'intervals';
  const spelling = spellFlats || (settings.notation === 'flat' && settings.mode === 'advanced') ? 'flat' : 'sharp';
  const placement = selected && staffPlacement(selected.pitch, spelling);
  const previous = adjacentTheoryTopic(topic, -1);
  const next = adjacentTheoryTopic(topic, 1);
  const index = theoryTopics.indexOf(topic);
  useEffect(() => setSelected(undefined), [topic]);
  function changeTopic(value: TheoryTopic) {
    setExpanded(false);
    setSelected(undefined);
    onTopicChange(value);
  }

  const selector = <View style={ui.card}>
    <MotionPressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)} style={ui.row}>
      <View style={styles.theoryTopicLabel}>
        <Text style={styles.muted}>{text.theoryTopic} · {text.question(index + 1, theoryTopics.length)}</Text>
        <Text style={ui.label}>{content.title}</Text>
      </View>
      <SettingsChevron expanded={expanded} />
    </MotionPressable>
    {expanded && <>
      <SettingsDivider />
      {theoryGroups.map((group, groupIndex) => <View key={group[0]}>
        <Text accessibilityRole="header" style={styles.theoryGroupLabel}>{labels.groups[groupIndex]}</Text>
        {group.map(item => <MotionPressable key={item} accessibilityRole="radio" accessibilityState={{ checked: topic === item }}
          onPress={() => changeTopic(item)} style={({ pressed }) => [styles.theoryOption, topic === item && styles.theoryOptionSelected, pressed && styles.pressed]}>
          <Text style={ui.label}>{theoryLesson(settings.language, item).title}</Text>
          {!fullAccess && advancedTheory.has(item) ? <Text style={styles.muted}>{fullAccessText[settings.language].locked}</Text>
            : topic === item && <Text style={styles.languageCheck}>✓</Text>}
        </MotionPressable>)}
      </View>)}
    </>}
  </View>;

  const lesson = <View style={ui.card}>
    <Text style={styles.lessonText}>{content.body}</Text>
    {topic === 'clefs' && <>
      <StaffClefExamples language={settings.language} />
      <Text style={styles.lessonText}>{clefTheoryText[settings.language].guitar}</Text>
    </>}
    {topic === 'intervals' && <IntervalTheoryGuide language={settings.language} />}
    {positions && <Text style={styles.muted}>{text.theoryTap}</Text>}
  </View>;

  const board = positions && fretsShown ? <View style={wide ? { height: boardHeight } : undefined}>
    <View style={wide ? styles.wideBoardRow : undefined}>
      <Fretboard key={topic} wide={wide} settings={{ ...settings, mode: spellFlats ? 'advanced' : settings.mode,
        notation: spellFlats ? 'flat' : settings.notation, first: Math.min(...fretsShown), last: Math.max(...fretsShown),
        strings: strings.map((string) => string.number) }} example={positions} tapped={selected}
        labelFor={topic === 'frets' ? (position) => noteLabel(position.note, 'both') : undefined}
        onSelect={(position) => {
          setSelected(position);
          playNote(position.pitch, settings.noteSound);
        }} />
      {selected && placement && (
        <View style={[styles.noteRow, wide && styles.wideMapNote]}>
          <StaffNote placement={placement} label={showNoteNames(placement.label, settings.language)} />
          <Text accessibilityLiveRegion="polite" style={wide ? styles.muted : styles.heading}>
            {topic === 'octaveMarks' ? theoryPracticeText[settings.language].octaveExample(showNoteNames(placement.label, settings.language),
              showNoteNames(soundingNoteLabel(selected.pitch, spelling), settings.language)) : `${showNoteNames(placement.label, settings.language)} · ${text.fretPosition(selected.string, selected.fret)}`}
          </Text>
        </View>
      )}
    </View>
  </View> : isExpanded ? <ExpandedTheoryGuide key={topic} topic={topic} settings={settings} audio={theoryAudio}
    fifthsSelection={fifthsSelection} onFifthsSelect={onFifthsSelect} openFifthsPractice={openFifthsPractice} openPentatonicPractice={openPentatonicPractice}
    onTune={() => openTool('tuner')} onMetronome={() => openTool('metronome')} onOctaves={() => changeTopic('octaveMarks')}
    onCapo={() => openTool('capo')} />
    : <FingerNotationGuide language={settings.language} />;

  const navigation = <View style={styles.theoryNavigation}>
    <View style={styles.theoryNavButton}><Button secondary disabled={!previous} onPress={() => { if (previous) changeTopic(previous); }}>{text.theoryPrevious}</Button></View>
    <Text style={styles.muted}>{index + 1} / {theoryTopics.length}</Text>
    <View style={styles.theoryNavButton}><Button disabled={!next} onPress={() => { if (next) changeTopic(next); }}>{text.theoryNext}</Button></View>
  </View>;

  const lessonAboveBoard = !wide || !positions || topic === 'clefs' || topic === 'intervals';
  return <>
    {selector}
    {lessonAboveBoard && lesson}
    {board}
    {!lessonAboveBoard && lesson}
    {topic === 'intervals' && <IntervalIdentificationButton language={settings.language} />}
    {(!isExpanded || topic === 'sevenths') && <Button onPress={onPractice}>
      {topic === 'sevenths' ? seventhText[settings.language].practice : theoryPracticeText[settings.language].start}
    </Button>}
    {navigation}
  </>;
}

function FingerTheoryPractice({ language, onClose }: { language: Settings['language']; onClose: () => void }) {
  const styles = useStyles();
  const [completed, setCompleted] = useState(0);
  const [attempt, setAttempt] = useState(0);
  return <ScrollView contentContainerStyle={styles.exerciseScroll}>
    <View style={styles.content}>
      <ScreenBackButton label={theoryPracticeText[language].back} onPress={onClose} />
      <Text accessibilityRole="header" style={styles.title}>{fingerNotationText[language].title}</Text>
      <ExerciseProgress completed={completed} total={fingerQuestions.length} />
      <FingerNotationQuiz key={attempt} language={language} onProgress={setCompleted} />
      {completed === fingerQuestions.length && <Button onPress={() => {
        setCompleted(0);
        setAttempt(value => value + 1);
      }}>{translations[language].newExercise}</Button>}
    </View>
  </ScrollView>;
}

function PracticeKnowledgeMap({ settings, entries, learned, onPractice }: {
  settings: Settings;
  entries: readonly PracticeEntry[];
  learned?: ReadonlySet<string>;
  onPractice: (position: Position) => void;
}) {
  const styles = useStyles();
  const text = translations[settings.language];
  const [selected, setSelected] = useState<Position>();
  const knowledge = useMemo(() => fretboardKnowledge(entries, learned), [entries, learned]);
  const result = selected ? knowledge.get(positionKey(selected)) : undefined;
  const seconds = result?.averageMs === undefined ? undefined : new Intl.NumberFormat(settings.language, {
    maximumFractionDigits: 1,
  }).format(result.averageMs / 1000);
  return <>
    <Text style={styles.muted}>{text.knowledgeMapHint}</Text>
    <Text style={styles.muted}>{(['unseen', 'review', 'known'] as const).map(status =>
      `${knowledgeSymbols[status]} ${text.knowledgeStatus[status]}`).join('   ')}</Text>
    <Fretboard settings={settings} knowledge={knowledge} tapped={selected} onSelect={setSelected} />
    {selected && <>
      <Text accessibilityLiveRegion="polite" style={styles.lessonText}>
        {text.fretPosition(selected.string, selected.fret)} · {text.knowledgeStatus[result?.status ?? 'unseen']}
      </Text>
      <Text style={styles.muted}>{text.knowledgeCounts(result?.correct ?? 0, result?.incorrect ?? 0)}</Text>
      {seconds !== undefined && <Text style={styles.muted}>{text.knowledgeAverage(seconds)}</Text>}
      <Button secondary onPress={() => onPractice(selected)}>{text.practicePosition}</Button>
    </>}
  </>;
}

function PracticeHistory({ settings, ready, revision, learned, onReview, onPracticePosition }: {
  settings: Settings;
  ready: boolean;
  revision: number;
  learned?: ReadonlySet<string>;
  onReview: (review: WeakPractice) => void;
  onPracticePosition: (position: Position) => void;
}) {
  const styles = useStyles();
  const ui = useSettingsStyles();
  const { language } = settings;
  const text = translations[language];
  const [entries, setEntries] = useState<PracticeEntry[]>();
  const [error, setError] = useState(false);
  const [limit, setLimit] = useState(30);
  const [today, setToday] = useState(() => practiceDay(new Date()));
  useEffect(() => {
    let active = true;
    loadPractice().then(items => { if (active) { setEntries(items); setError(false); } })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [revision]);
  useEffect(() => {
    const refresh = () => setToday(practiceDay(new Date()));
    const timer = setInterval(refresh, 60000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { clearInterval(timer); listener.remove(); };
  }, []);
  if (error) return <Text style={styles.incorrect}>{text.historyError}</Text>;
  if (!entries) return <Text style={styles.muted}>{text.historyLoading}</Text>;
  const streak = practiceStreak(entries, today);
  const review = ready ? weakPractice(entries, settings) : undefined;
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' });
  return (
    <>
      <View style={[ui.card, styles.streakCard]}>
        <View style={styles.streakHeader}>
          <Text accessible={false} style={styles.streakFlame}>🔥</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.streakCount}>
              <Text accessibilityLabel={text.currentStreak(streak.current)} style={styles.streakNumber}>{streak.current}</Text>
              <Text accessible={false} style={styles.streakUnit}>{text.streakDays(streak.current)}</Text>
            </View>
            <Text style={styles.muted}>{text.streakLabel}</Text>
          </View>
        </View>
        <View style={styles.streakWeek}>
          {practiceWeek(entries, today).map(day => {
            const localDate = new Date(day.day * 86400000);
            return <View key={day.day} accessible accessibilityLabel={date.format(localDate) + ', ' + (day.completed ? text.streakDone : day.future ? text.streakUpcoming : text.streakMissed)} style={styles.streakDay}>
              <Text style={styles.streakDayLabel}>{weekday.format(localDate)}</Text>
              <View style={[styles.streakDayBadge, day.completed && styles.streakDayDone, day.today && styles.streakDayToday]}>
                <Text accessible={false} style={styles.streakDayMark}>{day.completed ? '🔥' : day.future ? '·' : '○'}</Text>
              </View>
            </View>;
          })}
        </View>
        <SettingsDivider />
        <View style={styles.streakHeader}>
          <Text accessible={false} style={styles.streakRecordIcon}>🏆</Text>
          <Text style={styles.streakRecord}>{text.bestStreak(streak.best)}</Text>
        </View>
      </View>
      {review && <Button onPress={() => onReview(review)}>{text.reviewWeakSpots}</Button>}
      {ready && <CollapsibleSettingsGroup title={text.knowledgeMap} icon="▦" initiallyExpanded={false}>
        <PracticeKnowledgeMap settings={settings} entries={entries} learned={learned} onPractice={onPracticePosition} />
      </CollapsibleSettingsGroup>}
      {!entries.length && <Text style={styles.lessonText}>{text.historyEmpty}</Text>}
      <Text style={styles.heading}>{text.finishedCount(entries.length)}</Text>
      {entries.slice(0, limit).map((entry, index) => (
        <View key={entry.finishedAt + ':' + index} style={styles.result}>
          <Text style={styles.muted}>{date.format(entry.day * 86400000)}</Text>
          <Text style={styles.heading}>{text.exercises[entry.exercise]}</Text>
          <Text style={styles.lessonText}>{text.firstTry} · {entry.correct}/{entry.total}</Text>
        </View>
      ))}
      {entries.length > limit && <Button secondary onPress={() => setLimit(limit + 30)}>{text.showMore}</Button>}
    </>
  );
}

function Trainer() {
  const theme = useTheme();
  const styles = useStyles();
  const [page, setPage] = useState<Page>('home');
  const exerciseOrigin = useRef<'home' | 'history'>('home');
  const [guitarSetupSource, setGuitarSetupSource] = useState<'home' | 'quiz' | 'result' | 'history'>('home');
  const [deviceLanguage] = useState(() =>
    preferredLanguage(getLocales().map(({ languageCode, languageTag }) => languageCode ?? languageTag)));
  const [storedSettings, setSettings] = useState(() => ({ ...defaults, language: deviceLanguage }));
  const fullAccess = useFullAccess();
  const settings = useMemo(() => practiceSettingsForAccess(storedSettings, fullAccess.full), [storedSettings, fullAccess.full]);
  const [purchaseInvitation, setPurchaseInvitation] = useState(false);
  const invitationDismissed = useRef(false);
  const [ready, setReady] = useState(false);
  const [preferLandscape, setPreferLandscape] = useState(false);
  const [quizLandscape, setQuizLandscape] = useState(false);
  const [routeLandscape, setRouteLandscape] = useState(false);
  const [orientationFailed, setOrientationFailed] = useState(false);
  const [orientationReady, setOrientationReady] = useState(false);
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [theoryTopic, setTheoryTopic] = useState<TheoryTopic>(theoryTopics[0]);
  const [theoryQuery, setTheoryQuery] = useState('');
  const [recentTheoryTopic, setRecentTheoryTopic] = useState<TheoryTopic>();
  const [showTheoryIndex, setShowTheoryIndex] = useState(false);
  const [theoryOrigin, setTheoryOrigin] = useState<'theory-hub' | 'learning-path' | 'chords'>('theory-hub');
  const [returnChord, setReturnChord] = useState<string>();
  const [theoryTool, setTheoryTool] = useState<'tuner' | 'metronome' | 'capo'>();
  const theoryTopicChanged = useRef(false);
  const theoryTopicWrites = useRef(Promise.resolve());
  const pageScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [metronomeDialActive, setMetronomeDialActive] = useState(false);
  const lockMetronomeScroll = useCallback((adjusting: boolean) => {
    // Apply before the next move event, without waiting for the page to re-render.
    pageScroll.current?.getNativeScrollRef()?.setNativeProps({ scrollEnabled: !adjusting });
    setMetronomeDialActive(adjusting);
  }, []);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('theory-topic.v1').then(value => {
      if (!active || theoryTopicChanged.current || value === null) return;
      const topic = restoreTheoryTopic(value);
      setTheoryTopic(topic);
      if (topic === value) setRecentTheoryTopic(topic);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const onFretboardRoute = page === 'fretboard-route';
  const orientationPage = page === 'quiz' || page === 'map' || page === 'theory' || page === 'theory-practice' || onFretboardRoute;
  const landscapePreference = page === 'quiz' ? quizLandscape : onFretboardRoute ? routeLandscape : preferLandscape;
  const desiredLandscape = orientationPage && landscapePreference && hasFretboardOrientation;
  const wide = orientationPage && width > height;
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('fretboard-landscape.v1').then(value => {
      if (active) setPreferLandscape(value === 'true');
    }).catch(() => undefined).finally(() => { if (active) setOrientationReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!orientationReady || !hasFretboardOrientation) return;
    let active = true;
    setOrientationFailed(false);
    void setFretboardLandscape(desiredLandscape).catch(() => {
      if (active) setOrientationFailed(true);
    });
    return () => { active = false; };
  }, [desiredLandscape, orientationReady]);
  useEffect(() => {
    if (!orientationPage || !orientationReady || !hasFretboardOrientation || desiredLandscape === wide) return;
    const timer = setTimeout(() => setOrientationFailed(true), 1800);
    return () => clearTimeout(timer);
  }, [orientationPage, orientationReady, desiredLandscape, wide]);
  useEffect(() => {
    if (desiredLandscape === wide) setOrientationFailed(false);
  }, [desiredLandscape, wide]);
  function toggleOrientation() {
    const next = !desiredLandscape;
    if (page === 'quiz') {
      setQuizLandscape(next);
      return;
    }
    if (onFretboardRoute) {
      setRouteLandscape(next);
      return;
    }
    setPreferLandscape(next);
    void AsyncStorage.setItem('fretboard-landscape.v1', String(next)).catch(() => undefined);
  }
  const updates = useStoreUpdates(settings.language, ready);
  const [practiceRevision, setPracticeRevision] = useState(0);
  const [learningStep, setLearningStep] = useState<LearningStep>();
  const [routeIndex, setRouteIndex] = useState<number>();
  const [routeSettingsOpen, setRouteSettingsOpen] = useState(false);
  const [routePreferences, setRoutePreferences] = useState(defaultRoutePreferences);
  const [routePreferencesError, setRoutePreferencesError] = useState(false);
  const routePreferencesChanged = useRef(false);
  useEffect(() => {
    let active = true;
    loadRoutePreferences().then(preferences => {
      if (active && !routePreferencesChanged.current) setRoutePreferences(preferences);
    }).catch(() => { if (active) setRoutePreferencesError(true); });
    return () => { active = false; };
  }, []);

  function updateRoutePreferences(preferences: RoutePreferences) {
    routePreferencesChanged.current = true;
    setRoutePreferences(preferences);
    void saveRoutePreferences(preferences)
      .then(() => setRoutePreferencesError(false))
      .catch(() => setRoutePreferencesError(true));
  }
  const learningStepOrigin = useRef<'learning-path' | 'theory' | 'harmony'>('learning-path');
  const [fifthsSelection, setFifthsSelection] = useState<FifthsSelection>({ mode: 'major', sector: 0 });
  const [fifthsSequence, setFifthsSequence] = useState<readonly NamedChord[]>();
  const backFromFifthsPractice = useCallback(() => {
    setFifthsSequence(undefined);
    setPage('theory');
  }, []);
  const [harmonyOrigin, setHarmonyOrigin] = useState<'theory' | 'chords' | 'learning-path'>('theory');
  const [harmonyTab, setHarmonyTab] = useState<HarmonyTab>('theory');
  const [harmonyLookup, setHarmonyLookup] = useState(() => initialHarmonyLookup());
  const [harmonyOriginChord, setHarmonyOriginChord] = useState<string>();
  const [chordFromHarmony, setChordFromHarmony] = useState(false);
  const [melodySelection, setMelodySelection] = useState<MelodySelection>();
  const melodyListOffset = useRef(0);
  const melodyReturnOffset = useRef<number | undefined>(undefined);
  const [melodyOrigin, setMelodyOrigin] = useState<'theory-hub' | 'theory'>('theory-hub');
  const [capoOrigin, setCapoOrigin] = useState<'home' | 'theory-hub'>('home');
  const [mapOrigin, setMapOrigin] = useState<'home' | 'theory-hub'>('home');
  const learning = useLearningProgress(practiceRevision);
  const firstLessonsCompleted = learning.progress?.completed.length ?? 0;
  useEffect(() => {
    if (!fullAccess.free || invitationDismissed.current) return;
    let active = true;
    void Promise.all([loadPractice(), AsyncStorage.getItem('full-access-invitation.v1')]).then(([entries, dismissed]) => {
      if (active && !dismissed && !invitationDismissed.current) {
        setPurchaseInvitation(entries.length + firstLessonsCompleted >= 3);
      }
    }).catch(() => undefined);
    return () => { active = false; };
  }, [firstLessonsCompleted, fullAccess.free, practiceRevision]);

  function dismissPurchaseInvitation() {
    invitationDismissed.current = true;
    setPurchaseInvitation(false);
    void AsyncStorage.setItem('full-access-invitation.v1', '1').catch(() => undefined);
  }

  function requireFullAccess() {
    if (fullAccess.full) return true;
    fullAccess.setVisible(true);
    return false;
  }

  const accessText = fullAccessText[settings.language];
  const invitation = fullAccess.free && purchaseInvitation && <FullAccessInvitation language={settings.language}
    open={() => { dismissPurchaseInvitation(); fullAccess.setVisible(true); }} dismiss={dismissPurchaseInvitation} />;
  const scrollPath = useCallback((y: number, animated: boolean) => {
    pageScroll.current?.scrollTo({ y, animated });
  }, []);
  function openLearningStep(step?: LearningStep, origin: typeof learningStepOrigin.current = 'learning-path') {
    if (step && !starterSteps.has(step) && !requireFullAccess()) return;
    learningStepOrigin.current = origin;
    setLearningStep(step);
    if (step) setPage('learning-path');
    scrollPath(0, false);
  }
  function openHarmony(origin: 'theory' | 'chords' | 'learning-path', chord?: string) {
    if (!requireFullAccess()) return;
    setHarmonyOrigin(origin);
    setHarmonyOriginChord(chord);
    setHarmonyLookup(initialHarmonyLookup(chord, settings.notation === 'flat'));
    setHarmonyTab(origin === 'learning-path' ? 'caged' : origin === 'chords' ? 'lookup' : 'theory');
    setPage('harmony');
  }
  const backFromHarmony = useCallback(() => {
    if (harmonyOrigin === 'chords') setReturnChord(harmonyOriginChord);
    setPage(harmonyOrigin);
    setChordFromHarmony(false);
  }, [harmonyOrigin, harmonyOriginChord]);
  const backFromChord = useCallback(() => {
    setPage(chordFromHarmony ? 'harmony' : 'home');
    setChordFromHarmony(false);
    setReturnChord(undefined);
  }, [chordFromHarmony]);
  function selectTheoryTopic(topic: TheoryTopic) {
    if (advancedTheory.has(topic) && !requireFullAccess()) return;
    theoryTopicChanged.current = true;
    setShowTheoryIndex(false);
    setTheoryTopic(topic);
    setRecentTheoryTopic(topic);
    theoryTopicWrites.current = theoryTopicWrites.current.then(() => AsyncStorage.setItem('theory-topic.v1', topic)).catch(() => undefined);
    scrollPath(0, false);
  }
  function openTheory(topic: TheoryTopic | undefined, origin: 'theory-hub' | 'learning-path' | 'chords') {
    if (topic && advancedTheory.has(topic) && !requireFullAccess()) return;
    setTheoryOrigin(origin);
    setShowTheoryIndex(topic === undefined);
    if (topic) selectTheoryTopic(topic);
    else if (!fullAccess.full && advancedTheory.has(theoryTopic)) setTheoryTopic(theoryTopics[0]);
    setPage('theory');
  }
  const backFromTheory = useCallback(() => {
    setPage(theoryOrigin);
    setTheoryOrigin('theory-hub');
    setShowTheoryIndex(false);
  }, [theoryOrigin]);
  function openMelodyLibrary(origin: 'theory-hub' | 'theory') {
    if (!requireFullAccess()) return;
    melodyListOffset.current = 0;
    melodyReturnOffset.current = undefined;
    setMelodyOrigin(origin);
    setMelodySelection(undefined);
    setPage('melody-library');
  }
  const backFromMelodyLibrary = useCallback(() => {
    if (melodySelection) {
      melodyReturnOffset.current = melodyListOffset.current;
      setMelodySelection(undefined);
    } else setPage(melodyOrigin);
  }, [melodyOrigin, melodySelection]);

  const restoreMelodyScroll = useCallback(() => {
    if (melodyReturnOffset.current === undefined) return;
    const offset = melodyReturnOffset.current;
    melodyReturnOffset.current = undefined;
    scrollPath(offset, false);
  }, [scrollPath]);

  useEffect(() => {
    if (page !== 'melody-library' || melodySelection || melodyReturnOffset.current === undefined) return;
    const frame = requestAnimationFrame(restoreMelodyScroll);
    return () => cancelAnimationFrame(frame);
  }, [melodySelection, page, restoreMelodyScroll]);
  const reminders = usePracticeReminders(settings.language, ready, practiceRevision, () => setPage('home'));
  const [storageError, setStorageError] = useState(false);
  const [learned, setLearned] = useState<ReadonlySet<string>>();
  const [learnedSaving, setLearnedSaving] = useState(false);
  useEffect(() => {
    let active = true;
    loadLearnedPositions().then(positions => { if (active) setLearned(positions); })
      .catch(() => { if (active) setStorageError(true); });
    return () => { active = false; };
  }, []);
  const [session, setSession] = useState<Session | null>(null);
  const [practiceSettingsSection, setPracticeSettingsSection] = useState<PracticeSettingsSection>();
  useEffect(() => {
    if (fullAccess.full) return;
    if (page === 'fretboard-route' || page === 'chord-practice' || page === 'harmony' || page === 'melody-library') {
      setPage('home');
    }
    if (page === 'learning-path' && learningStep && !starterSteps.has(learningStep)) setLearningStep(undefined);
    if ((page === 'theory' || page === 'theory-practice') && advancedTheory.has(theoryTopic)) {
      setTheoryTopic(theoryTopics[0]);
      setPage('theory-hub');
    }
  }, [fullAccess.full, learningStep, page, theoryTopic]);
  const exerciseSettingsOpen = practiceSettingsSection !== undefined;
  const sessionDisplay = exerciseAnswerDisplay(settings, session?.exercise ?? 'name');
  const automaticAnswer = page === 'quiz' && session ? autoAdvanceAnswer(session, settings) : undefined;
  useQuestionAutoAdvance(exerciseSettingsOpen ? undefined : automaticAnswer, () => {
    if (session) advanceSession(session);
  });
  const guitarPractice = useGuitarPractice(page === 'quiz' && !exerciseSettingsOpen && !!session?.guitar, () => guitarAudio?.stop(), pitch => {
    if (page !== 'quiz' || exerciseSettingsOpen || !session?.guitar) return;
    const elapsedMs = readQuestionTime();
    setSession(current => {
      if (!current?.guitar || current.index !== session.index || current.questions !== session.questions || current.answers[current.index]) return current;
      if (pitch !== current.questions[current.index].pitch) {
        return { ...current, retrying: true, hintOpen: false, wrongAttempts: (current.wrongAttempts ?? 0) + 1 };
      }
      return { ...current, answers: [...current.answers, {
        correct: !current.retrying, guitar: true, mistakes: current.wrongAttempts, elapsedMs, display: sessionDisplay,
      }] };
    });
  });
  const readQuestionTime = useQuestionTimer(session?.questions, session?.index, session?.guitar === true,
    page === 'quiz' && !exerciseSettingsOpen && !!session && !session.answers[session.index] && (!session.guitar || guitarPractice.status === 'listening'));
  const savedResult = useRef<Session | null>(null);
  const [historySaveFailed, setHistorySaveFailed] = useState(false);
  useEffect(() => {
    if (page !== 'result' || !session || savedResult.current === session) return;
    savedResult.current = session;
    setHistorySaveFailed(false);
    void savePractice(practiceResult(session, sessionDisplay, new Date()))
      .then(() => setPracticeRevision(n => n + 1))
      .catch(() => setHistorySaveFailed(true));
  }, [page, session, sessionDisplay]);
  const currentPage = useRef(page);
  currentPage.current = page;
  const recordedSession = useRef<Session | null>(null);
  const updateDialogBusy = updates.isBusy;
  useEffect(() => {
    if ((Platform.OS !== 'android' && Platform.OS !== 'ios') || page !== 'result' || !session || recordedSession.current === session) return;
    recordedSession.current = session;
    void recordFinishedExercise(() => currentPage.current === 'result' &&
      recordedSession.current === session && AppState.currentState === 'active' && !updateDialogBusy());
  }, [page, session, updateDialogBusy]);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(settingsKey)
      .then((raw) => { if (active) setSettings(readSettings(raw, deviceLanguage)); })
      .catch(() => { if (active) setStorageError(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [deviceLanguage]);

  const goBack = useCallback(() => {
    if (page === 'home') return false;
    if (page === theoryTool) {
      setTheoryTool(undefined);
      setPage('theory');
    } else if (page === 'theory') backFromTheory();
    else if (page === 'chord-practice' && fifthsSequence) backFromFifthsPractice();
    else if (page === 'chords') backFromChord();
    else if (page === 'harmony') backFromHarmony();
    else if (page === 'melody-library') backFromMelodyLibrary();
    else if (page === 'capo') setPage(capoOrigin);
    else if (page === 'map') setPage(mapOrigin);
    else if (page === 'fretboard-route' && routeIndex !== undefined) {
      setRouteIndex(undefined);
      scrollPath(0, false);
    }
    else if (page === 'learning-path' && learningStep) {
      setLearningStep(undefined);
      if (learningStepOrigin.current === 'learning-path') scrollPath(0, false);
      else setPage(learningStepOrigin.current);
      learningStepOrigin.current = 'learning-path';
    } else if (page === 'guitar-tuning') setPage('guitar-setup');
    else if (page === 'guitar-setup') setPage(guitarSetupSource);
    else if (page === 'theory-practice') setPage('theory');
    else if (page === 'quiz' || page === 'result') setPage(exerciseOrigin.current);
    else setPage('home');
    return true;
  }, [backFromChord, backFromFifthsPractice, backFromHarmony, backFromMelodyLibrary, backFromTheory,
    capoOrigin, fifthsSequence, guitarSetupSource, learningStep, mapOrigin, page, routeIndex, scrollPath, theoryTool]);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => listener.remove();
  }, [goBack]);

  useEffect(() => {
    if (!orientationPage && page !== 'learning-path' && page !== 'melody-library') return;
    return () => {
      void guitarAudio?.stop().catch((error) => console.warn('Could not stop guitar audio', error));
    };
  }, [learningStep, melodySelection, orientationPage, page]);

  function updateSettings(next: Settings) {
    // Updating a free setting must not overwrite a saved premium preference.
    const rangeChanged = next.first !== settings.first || next.last !== settings.last;
    const saved = fullAccess.full ? next : {
      ...next,
      mode: storedSettings.mode,
      first: rangeChanged ? next.first : storedSettings.first,
      last: rangeChanged ? next.last : storedSettings.last,
    };
    setSettings(saved);
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(settingsKey, JSON.stringify(saved)))
      .then(() => setStorageError(false))
      .catch(() => setStorageError(true));
  }

  function updatePracticeSettings(next: Settings) {
    if (page === 'quiz' && session) {
      const fretboardChanged = settings.first !== next.first || settings.last !== next.last ||
        settings.strings !== next.strings || settings.mode !== next.mode;
      const positions = fretboardChanged ? availablePositions(next) : undefined;
      if (positions?.length === 0) {
        Alert.alert(text.practiceSettingsTitle, text.emptyRange);
        return;
      }
      if (positions) setSession(updateSessionFretboard(session, next, positions));
      else setSession(current => {
        if (!current) return current;
        const display = exerciseAnswerDisplay(next, current.exercise);
        return updateFindSearchDisplay(current, sessionDisplay, display);
      });
    }
    updateSettings(next);
  }

  function start(exercise: Exercise, questions?: Position[], guitar = false,
    origin = page === 'history' ? 'history' : page === 'result' ? exerciseOrigin.current : 'home') {
    if (questions && !fullAccess.full && questions.some(position =>
      position.fret > starterLastFret || !naturalNotes.includes(position.note))) {
      requireFullAccess();
      return;
    }
    const items = questions ?? makeQuestions({ ...settings, findInput: guitar ? 'guitar' : 'touch' }, exercise);
    if (items.length === 0) return;
    exerciseOrigin.current = origin;
    setQuizLandscape(false);
    setSession(createSession(exercise, items, guitar));
    setPage('quiz');
  }

  function startNewExercise(exercise: Exercise) {
    if (availablePositions(settings).length === 0) {
      setPracticeSettingsSection('fretboard');
      return;
    }
    if (exercise === 'find' && settings.findInput === 'guitar') {
      setGuitarSetupSource(page === 'result' ? 'result' : 'home');
      setPage('guitar-setup');
      return;
    }
    start(exercise);
  }

  function startWeakPractice({ exercise, guitar, questions }: WeakPractice) {
    if (!guitar) {
      start(exercise, questions);
      return;
    }
    setSession(createSession(exercise, questions, true));
    setGuitarSetupSource('history');
    setPage('guitar-setup');
  }

  function toggleLearned(position: Position) {
    if (!learned || learnedSaving) return;
    const key = positionKey(position);
    const marked = !learned.has(key);
    setLearnedSaving(true);
    void setLearnedPosition(key, marked).then(() => {
      const next = new Set(learned);
      if (marked) next.add(key);
      else next.delete(key);
      setLearned(next);
    }).catch(() => Alert.alert(marked ? text.markLearned : text.returnToLearning, text.storageError))
      .finally(() => setLearnedSaving(false));
  }

  function onProgressRestored() {
    setPracticeRevision(value => value + 1);
    void loadLearnedPositions().then(setLearned).catch(() => setStorageError(true));
  }

  function changeAnswerMethod(guitar: boolean) {
    if (!session) return;
    const next = switchFindInput(session, guitar);
    if (next.offerSetup) {
      setGuitarSetupSource('quiz');
      setPage('guitar-setup');
      return;
    }
    setSession(current => current && switchFindInput(current, guitar).session);
  }

  function advanceSession(activeSession: Session, skipped = false) {
    const next = finishQuestion(activeSession, skipped, sessionDisplay);
    setSession(next.session);
    if (next.done) setPage('result');
  }

  function beginGuitarPractice() {
    if (guitarSetupSource === 'quiz') {
      setSession(current => current && switchFindInput(current, true, true).session);
      setPage('quiz');
    } else {
      const origin = guitarSetupSource === 'history' ? 'history' : guitarSetupSource === 'result' ? exerciseOrigin.current : 'home';
      start('find', guitarSetupSource === 'history' ? session?.questions : undefined, true, origin);
    }
  }

  function answer(value: number | Position, pitch: number) {
    if (session?.guitar || exerciseSettingsOpen) return;
    const elapsedMs = readQuestionTime();
    playNote(pitch, settings.noteSound);
    setSession((current) => {
      if (!current || current.guitar || current.answers[current.index]) return current;
      const target = current.questions[current.index];
      if (current.exercise === 'find-all' && typeof value !== 'number') {
        const targets = playablePositions.filter((position) => matchesFindPosition(target, position, 'find-all', sessionDisplay));
        const search = selectNotePosition(current.search, value, targets);
        if (search === current.search) return current;
        const wrongAttempts = (current.wrongAttempts ?? 0) + Number(Boolean(search.mistake));
        const answers = search.found.length === targets.length
          ? [...current.answers, { correct: !search.hadMistake, elapsedMs, mistakes: wrongAttempts, targetCount: targets.length, display: sessionDisplay }]
          : current.answers;
        return { ...current, search, answers, hintOpen: false, wrongAttempts };
      }
      const selected = typeof value === 'number' ? undefined : value;
      const correct = selected ? matchesFindPosition(target, selected, 'find', sessionDisplay)
        : value === (usingStaff ? target.pitch : target.note);
      if (!correct) {
        return { ...current, retrying: true, hintOpen: false, search: { ...current.search, mistake: selected },
          wrongAttempts: (current.wrongAttempts ?? 0) + 1 };
      }
      return { ...current, answers: [...current.answers, {
        correct: !current.retrying, selected, elapsedMs, mistakes: current.wrongAttempts, display: sessionDisplay,
      }] };
    });
  }

  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const usingStaff = sessionDisplay === 'staff';
  const playablePositions = availablePositions(settings);
  const playable = ready && playablePositions.length > 0;
  const findExercise = settings.findMode === 'all' ? 'find-all' : 'find';
  const text = translations[settings.language];
  const guitarText = guitarPracticeTranslations[settings.language];
  const orientationButton = hasFretboardOrientation && (
    <MotionPressable accessibilityRole="button" accessibilityLabel={desiredLandscape ? text.portrait : text.landscape}
      onPress={toggleOrientation} style={({ pressed }) => [styles.rotateButton, pressed && styles.pressed]}>
      <View accessible={false} style={styles.rotateGlyph}>
        <View style={[styles.phoneOutline, desiredLandscape && styles.portraitOutline]} />
        <Text style={styles.rotateIcon}>↻</Text>
      </View>
    </MotionPressable>
  );
  const orientationHint = page !== 'theory' && !wide && !desiredLandscape && hasFretboardOrientation &&
    shouldSuggestLandscape(page === 'map' ? 0 : settings.first, page === 'map' ? 12 : settings.last) &&
    <MotionPressable accessibilityRole="button" onPress={toggleOrientation} style={styles.orientationHint}><Text style={styles.orientationHintText}>{text.landscapeHint} · {text.landscape} ›</Text></MotionPressable>;
  const orientationError = orientationFailed && <Text style={styles.incorrect}>{text.orientationError}</Text>;
  const melodyText = melodyLibraryText[settings.language];
  const melodyTitle = melodySelection ? libraryWorkTitle(melodySelection, settings.language) : melodyText.title;
  const title = page === 'home' ? appConfig.name
    : page === 'learning-path' ? learningStep ? learningPathText[settings.language].steps[learningStep][0]
      : learningPathText[settings.language].title
    : page === 'melody-library' ? melodyTitle
    : page === 'chords' ? chordTranslations[settings.language].title
    : page === 'harmony' ? harmonyText[settings.language].title
    : page === 'chord-practice' ? chordPracticeTranslations[settings.language].title
    : page === 'fretboard-route' ? fretboardRouteText[settings.language].title
    : page === 'metronome' ? metronomeTranslations[settings.language].title
    : page === 'guitar-setup' ? guitarText.setup
    : page === 'tuner' || page === 'guitar-tuning' ? tunerTranslations[settings.language].title
    : page === 'history' ? text.history
    : page === 'theory' || page === 'theory-hub' ? text.theory
    : page === 'capo' ? capoText[settings.language].title
    : page === 'map' ? text.map
      : page === 'settings' ? text.settings
        : page === 'result' ? text.result
          : session ? text.exercises[session.exercise] : '';

  function renderSession() {
    if (!session) return null;
    const activeSession = session;
    const { exercise, guitar, questions, answers, index, search } = activeSession;
    if (page === 'result') {
      const wrong = questions.filter((_, item) => !answers[item].correct);
      return (
        <>
          <View style={styles.result}>
            <Text style={styles.score}>{questions.length - wrong.length} / {questions.length}</Text>
            <Text style={styles.muted}>{text.firstTry}</Text>
          </View>
          {historySaveFailed && <Text style={styles.incorrect}>{text.historySaveError}</Text>}
          {wrong.length > 0 && (
            <Text style={styles.muted}>{text.reviewWeakSpots} · {[...new Set(wrong.map(position =>
              showNoteNames(noteLabel(position.note, notation), settings.language)))].join(', ')}</Text>
          )}
          {wrong.length > 0 && (
            <Button onPress={() => start(exercise, wrong, guitar)}>{text.repeatMistakes(wrong.length)}</Button>
          )}
          <Button secondary onPress={() => startNewExercise(exercise)}>{text.newExercise}</Button>
          {invitation}
          <ReminderInvitation language={settings.language} reminders={reminders} />
        </>
      );
    }

    const target = questions[index];
    const feedback = answers[index];
    const naming = exercise === 'name';
    const nameFormat = getNameAnswerFormat(settings);
    const findingAll = exercise === 'find-all';
    const findingOnString = exercise === 'find';
    const spelling = notation === 'flat' || (notation === 'both' && index % 2 === 1) ? 'flat' : 'sharp';
    const touchStaffTarget = usingStaff ? staffPlacement(target.pitch, spelling) : undefined;
    const nameStaffEnabled = settings.nameStaff ?? false;
    const nameStaffTarget = naming && (usingStaff ? !!feedback : nameStaffEnabled)
      ? touchStaffTarget ?? staffPlacement(target.pitch, spelling) : undefined;
    const nameStaffCue = nameStaffTarget && <ExerciseStaff placement={nameStaffTarget} label={text.staff} visible />;
    const findFormat = getFindPromptDisplay(settings);
    const findStaffEnabled = isFindStaffVisible(settings, guitar);
    const wideFind = wide && findingOnString;
    const findStaffTarget = !naming && (findStaffEnabled || wideFind)
      ? touchStaffTarget ?? staffPlacement(target.pitch, spelling)
      : undefined;
    const label = (name: string) => showNoteNames(name, settings.language);
    const targetLetters = noteLabel(target.note, notation);
    const expected = label(targetLetters);
    const guitarLabel = label(soundingNoteLabel(target.pitch, notation));
    const touchLabel = touchStaffTarget ? label(touchStaffTarget.label) : expected;
    const answerLabel = naming ? formattedNote(targetLetters, settings.language, nameFormat)
      : feedback?.guitar ? guitarLabel : text.answerOnString(touchLabel, target.string);
    const correctFeedback = answerLabel === undefined ? text.correctShort : text.correct(answerLabel);
    const guitarMatches = feedback?.guitar
      ? playablePositions.filter(position => matchesFindPosition(target, position, 'find-all', 'staff'))
      : undefined;
    const foundPositions = guitarMatches ?? (findingAll ? search.found : undefined);
    const shownNote = formattedNote(guitar ? soundingNoteLabel(target.pitch, notation) : targetLetters,
      settings.language, findFormat);
    const prompt = findingAll ? text.findAllPrompt(shownNote, settings.first, settings.last)
      : naming ? text.namePrompt : text.findPrompt(shownNote, target.string);
    const missed = !feedback && (session.retrying || search.mistake);
    const hintPosition = findingAll
      ? playablePositions.find((position) => matchesFindPosition(target, position, 'find-all', sessionDisplay)
        && !search.found.some((found) => samePosition(found, position)))
      : target;
    const answerMethod = findingOnString && (
      <ExerciseInput language={settings.language} guitar={guitar} vertical={wideFind} onChange={changeAnswerMethod} />
    );
    const notationCue = findingOnString && <>
      <ExerciseStringCue label={text.stringLabel} string={target.string} />
      {findStaffTarget && <ExerciseStaff placement={findStaffTarget}
        label={shownNote ?? text.staff} visible={findStaffEnabled} />}
    </>;
    const guitarStatus = guitar && !feedback && <>
      <Text accessibilityLiveRegion="polite" style={styles.muted}>{guitarText[guitarPractice.status]}</Text>
      {(guitarPractice.status === 'error' || guitarPractice.status === 'denied') &&
        <Button onPress={guitarPractice.retry}>{guitarText.retry}</Button>}
    </>;
    const questionActions = feedback && findingAll && automaticAnswer ? null : feedback ? (
      <>
        {feedback.guitar ? <GuitarAnswerFeedback label={correctFeedback} />
          : !findingAll && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{correctFeedback}</Text>}
        {!automaticAnswer && (
          <Button onPress={() => advanceSession(activeSession)}>{index === questions.length - 1 ? text.showResults : text.next}</Button>
        )}
      </>
    ) : missed && hintPosition && (
      <>
        <Text accessibilityLiveRegion="polite" style={session.hintOpen ? styles.muted : styles.incorrect}>
          {session.hintOpen
            ? naming || guitar ? text.nameHint(label(strings[target.string - 1].name), target.fret)
              : text.searchHint(hintPosition.string, label(strings[hintPosition.string - 1].name))
            : guitar ? guitarText.wrong : naming ? text.tryAgain : text.wrongPosition}
        </Text>
        <View style={[styles.actionRow, wideFind && styles.wideFindActionRow]}>
          {session.retrying && <Button secondary onPress={() => advanceSession(activeSession, true)}>{text.skip}</Button>}
          {!session.hintOpen && <View style={styles.hintAction}>
            <Button onPress={() => setSession({ ...session, hintOpen: true })}>{text.hint}</Button>
          </View>}
        </View>
      </>
    );

    let answerChoices: ReactNode;
    if (naming && !feedback) {
      const notes = settings.mode === 'basic' ? naturalNotes : chromaticNotes;
      const gap = wide ? space.xs : space.sm;
      const availableWidth = width - insets.left - insets.right - (wide ? 16 : 2 * space.lg);
      const gridWidth = wide ? availableWidth : Math.min(690, availableWidth);
      const showNames = nameFormat === 'both';
      const alternateNames = notation === 'both' && settings.mode === 'advanced';
      const textCardWidth = alternateNames ? 88 : showNames ? 68 : 48;
      const minCardWidth = usingStaff ? 68 : Math.ceil(textCardWidth * Math.max(1, fontScale));
      const grid = noteAnswerGrid(gridWidth, notes.length, wide, minCardWidth, gap);
      const octaveStart = target.pitch - target.note;
      const placements = usingStaff ? notes.map(note => staffPlacement(octaveStart + note, spelling)) : [];
      const range = usingStaff ? { lowest: placements[0].step, highest: placements[placements.length - 1].step } : undefined;

      answerChoices = <AnswerChoices {...grid} gap={gap}>
        {notes.map((note, choiceIndex) => {
          const color = settings.noteColors ? noteColor(note) : undefined;
          const pitch = octaveStart + note;
          const placement = placements[choiceIndex];
          if (placement) {
            return <MotionPressable key={note} accessibilityRole="button" accessibilityLabel={label(placement.label)}
              style={({ pressed }) => [styles.staffChoice, pressed && styles.pressed]}
              onPress={() => answer(pitch, pitch)}>
              <StaffNote placement={placement} color={color} compact={wide || grid.cardWidth < 92} range={range} />
            </MotionPressable>;
          }
          const letters = noteLabel(note, notation);
          return <Choice key={note} label={letters} selected={false} color={color}
            noteTile={{
              caption: showNames ? letters.split(' / ').map(name => localizedNoteName(name, settings.language) ?? name).join('\n') : undefined,
              accessibilityLabel: formattedNote(letters, settings.language, nameFormat) ?? letters,
              minHeight: (showNames ? (alternateNames ? 68 : 52) : 44) * Math.max(1, fontScale),
            }}
            onPress={() => answer(note, pitch)} />;
        })}
      </AnswerChoices>;
    }

    return (
      <>
        <ScrollView key={index} style={styles.quizScroll} contentContainerStyle={wide ? styles.wideScroll : styles.exerciseScroll}>
          <View style={[styles.content, !wide && styles.quizContent, wide && styles.wideContent]}>
            <View style={styles.quizHeader}>
              {screenBack}
              {wide && <Text accessibilityRole="header" style={styles.widePrompt}>{prompt}</Text>}
              <Text style={[styles.muted, styles.questionCount, wide && styles.wideQuestionCount]}>{text.question(index + 1, questions.length)}</Text>
              {naming && !usingStaff && <ExerciseStaffToggle language={settings.language} visible={nameStaffEnabled}
                onChange={nameStaff => updateSettings({ ...settings, nameStaff })} />}
              {findingOnString && findFormat !== 'staff' &&
                <ExerciseStaffToggle language={settings.language} visible={findStaffEnabled}
                  onChange={visible => updateSettings(guitar
                    ? { ...settings, guitarStaff: visible } : { ...settings, touchFindStaff: visible })} />}
              <MotionPressable accessibilityRole="button" accessibilityLabel={text.practiceSettingsTitle}
                onPress={() => setPracticeSettingsSection(naming ? 'name' : 'find')}
                style={({ pressed }) => [styles.rotateButton, pressed && styles.pressed]}>
                <Text accessible={false} style={styles.findSettingsGlyph}>⚙︎</Text>
              </MotionPressable>
              {orientationButton}
            </View>
            <ExerciseProgress completed={index + Number(!!feedback)} total={questions.length} />
            {!wide && answerMethod}
            {!wide && <Text accessibilityRole="header" style={styles.prompt}>{prompt}</Text>}
            {!wide && (naming ? nameStaffCue : notationCue)}
            {(!guitar || session.hintOpen || !!feedback) && orientationHint}{orientationError}
            {!wide && guitarStatus}
            {storageError && <Text style={styles.incorrect}>{text.storageError}</Text>}
            <View style={wide ? [styles.wideBoardRow, naming && styles.wideNameBoard] : undefined}>
              {wide && nameStaffCue}
              {wideFind && <View style={styles.wideFindControls}>
                {answerMethod}
                {notationCue}
                {guitarStatus}
                {questionActions}
              </View>}
              {findingAll && (
                <View style={[styles.noteRow, wide && styles.wideMapNote]}>
                  {findStaffTarget && <StaffNote placement={findStaffTarget} label={shownNote ?? text.staff} />}
                  <Text accessibilityLiveRegion="polite" style={feedback ? styles.feedback : styles.muted}>
                    {feedback && '✓ '}{text.found(search.found.length, feedback?.targetCount ?? playablePositions.filter((position) =>
                      matchesFindPosition(target, position, 'find-all', sessionDisplay)).length)}
                  </Text>
                </View>
              )}
              {(!guitar || session.hintOpen || !!feedback) && <>
                {!wide && settings.last - settings.first > 5 && <Text style={styles.muted}>{text.scrollHint}</Text>}
                <Fretboard
                  settings={{ ...settings, noteDisplay: sessionDisplay }}
                  wide={wide}
                  compact={wide && naming}
                  hideStringNames={naming && target.fret === 0}
                  target={naming ? target : undefined}
                  tapped={feedback?.guitar ? undefined : feedback?.selected ?? search.mistake}
                  solution={!foundPositions && (feedback || (guitar && session.hintOpen)) ? target : undefined}
                  showSolutionLabel={!(naming && usingStaff)}
                  found={foundPositions}
                  focusFret={guitarMatches?.length ? Math.min(...guitarMatches.map(({ fret }) => fret)) : undefined}
                  onSelect={!guitar && !naming && !feedback ? (position) => answer(position, position.pitch) : undefined}
                />
              </>}
            </View>
            {!wide && answerChoices}
          </View>
        </ScrollView>
        {wide && answerChoices && (
          <ScrollView style={styles.wideAnswerDock} contentContainerStyle={styles.wideAnswerInset} bounces={false}>
            {answerChoices}
          </ScrollView>
        )}
        {!wideFind && questionActions && (
          <View style={[styles.footer, wide && styles.wideFooter]}>
            <ScrollView bounces={false} contentContainerStyle={styles.footerInset}>
              <View style={[styles.content, wide && styles.wideActions]}>
                {questionActions}
              </View>
            </ScrollView>
          </View>
        )}
      </>
    );
  }

  const storePlatform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : undefined;
  const guitarStartLabel = guitarSetupSource === 'quiz' ? guitarText.resume : guitarText.begin;
  const onPathMap = page === 'learning-path' && !learningStep;
  const screenBack = <ScreenBackButton label={screenBackLabels[settings.language]} onPress={goBack} />;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'} hidden={wide} />
      {page === 'quiz' && session?.guitar && <GuitarPracticeScreenAwake />}
      {onPathMap && <View style={[styles.content, styles.pathMapHeader]}>
        <View style={styles.toolHeader}>
          {screenBack}
          <Text accessibilityRole="header" style={styles.toolTitle}>{title}</Text>
        </View>
        <Button secondary onPress={() => openTheory(undefined, 'learning-path')}>{text.theory}</Button>
      </View>}
      {page === 'quiz' ? renderSession() : page === 'theory-practice' && theoryTopic === 'fingers' ? (
        <FingerTheoryPractice language={settings.language} onClose={goBack} />
      ) : page === 'theory-practice' && theoryTopic !== 'fingers' && !isExpandedTheoryTopic(theoryTopic) ? (
        <TheoryPractice key={theoryTopic} settings={settings} wide={wide} topic={theoryTopic}
          orientationButton={orientationButton} orientationError={orientationError}
          onClose={goBack} onUpdate={updateSettings} />
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" scrollEnabled={page !== 'metronome' || !metronomeDialActive}
          ref={pageScroll} key={page}
          onScroll={page === 'melody-library' && !melodySelection ? event => {
            if (melodyReturnOffset.current === undefined) melodyListOffset.current = event.nativeEvent.contentOffset.y;
          } : undefined}
          scrollEventThrottle={16}
          onContentSizeChange={page === 'melody-library' && !melodySelection ? restoreMelodyScroll : undefined}
          contentContainerStyle={page === 'home' ? styles.homeScroll : wide ? styles.wideScroll : (page === 'map' || page === 'theory') ? styles.exerciseScroll : page === 'settings' ? styles.settingsScroll : styles.scroll}>
          <View style={[styles.content, page === 'home' && styles.homeContent, page === 'settings' && styles.settingsContent, wide && (page === 'theory' || onFretboardRoute ? styles.wideScrollableContent : styles.wideContent)]}>
            {page !== 'home' && !onPathMap && <View style={styles.toolHeader}>
              {screenBack}
              <Text accessibilityRole="header" style={styles.toolTitle}>{title}</Text>
              {onFretboardRoute && <MotionPressable accessibilityRole="button" accessibilityLabel={text.practiceSettingsTitle}
                onPress={() => setRouteSettingsOpen(true)}
                style={({ pressed }) => [styles.rotateButton, pressed && styles.pressed]}>
                <Text accessible={false} style={styles.findSettingsGlyph}>⚙︎</Text>
              </MotionPressable>}
              {(page === 'map' || page === 'theory' || onFretboardRoute) && orientationButton}
            </View>}
            {(page === 'map' || page === 'theory') && orientationHint}
            {(page === 'map' || page === 'theory' || onFretboardRoute) && orientationError}
            {storageError && <Text style={styles.incorrect}>{text.storageError}</Text>}
            {page === 'home' && <PracticeHome settings={settings} ready={ready} playable={playable}
              findExercise={findExercise} fullAccess={fullAccess.full} path={learning.progress} routeInput={routePreferences.input} start={startNewExercise}
              open={destination => {
                if ((destination === 'fretboard-route' || destination === 'chord-practice') && !requireFullAccess()) return;
                if (destination === 'chord-practice') setFifthsSequence(undefined);
                if (destination === 'fretboard-route') {
                  setRouteIndex(undefined);
                  setRouteLandscape(false);
                  setRouteSettingsOpen(false);
                }
                if (destination === 'learning-path') openLearningStep();
                if (destination === 'tuner' || destination === 'metronome') setTheoryTool(undefined);
                if (destination === 'capo') setCapoOrigin('home');
                if (destination === 'map') setMapOrigin('home');
                setPage(destination);
              }} tapTitle={reminders.tapTitle} />}
            {page === 'theory-hub' && <TheoryHome fullAccess={fullAccess.full} language={settings.language} ready={ready} recent={recentTheoryTopic} libraryLabel={melodyText.title}
              query={theoryQuery} onQueryChange={setTheoryQuery}
              onTopic={topic => openTheory(topic, 'theory-hub')} onLibrary={() => openMelodyLibrary('theory-hub')}
              onCapo={() => { setCapoOrigin('theory-hub'); setPage('capo'); }}
              onMap={() => { setMapOrigin('theory-hub'); setPage('map'); }} />}
            {onPathMap && invitation}
            {page === 'learning-path' && <LearningPathScreen settings={settings} fullAccess={fullAccess.full} step={learningStep}
              progress={learning.progress} readError={learning.error} retry={learning.retry} save={learning.save}
              open={openLearningStep} scrollTo={scrollPath} play={playLearningNote}
              openTheory={topic => openTheory(topic, 'learning-path')}
              openCagedTheory={() => openHarmony('learning-path')}
              playReference={playLearningReference}
              onRestartOnMistakeChange={restartMelodyOnMistake => updateSettings({ ...settings, restartMelodyOnMistake })}
              stopReference={stopNotePlayback} />}
            {page === 'melody-library' && <MelodyLibraryScreen settings={settings} selection={melodySelection}
              capoAudio={theoryAudio}
              open={selection => { setMelodySelection(selection); scrollPath(0, false); }}
              play={playLearningNote}
              playReference={playLearningReference}
              onRestartOnMistakeChange={restartMelodyOnMistake => updateSettings({ ...settings, restartMelodyOnMistake })}
              stopReference={stopNotePlayback} />}
            {page === 'settings' && (
              <>
                <GeneralSettings settings={settings} update={updateSettings}
                  openPracticeSettings={() => setPracticeSettingsSection('overview')} />
                {theme.ready && <ThemeSettings language={settings.language} />}
                {theme.storageError && <Text style={styles.incorrect}>{text.storageError}</Text>}
                {fullAccess.enabled && <SettingsGroup title={accessText.title}>
                  <SettingsRow icon="☆" label={fullAccess.full ? accessText.unlocked : accessText.unlock}
                    onPress={() => fullAccess.setVisible(true)} />
                </SettingsGroup>}
                <ReminderSettings language={settings.language} reminders={reminders} />
                {(Platform.OS === 'android' || Platform.OS === 'ios') && (
                  <ProgressBackupSettings language={settings.language} onRestored={onProgressRestored} />
                )}
                <SettingsGroup title={text.settingsAbout}>
                  {storePlatform && <>
                    <SettingsRow icon="↻" label={updates.checking ? text.checkingUpdates : text.checkUpdates} disabled={updates.checking || !ready} onPress={updates.check} />
                    <SettingsDivider />
                    <SettingsRow icon="☆" label={text.rateApp} onPress={() => {
                      void openReviewPage().then(result => {
                        if (result === 'unpublished') Alert.alert(text.rateApp, text.storeUnavailable);
                      }).catch(() => Alert.alert(text.rateApp, Platform.OS === 'ios' ? text.storeError.replaceAll('Google Play', 'App Store') : text.storeError));
                    }} />
                    <SettingsDivider />
                    <ShareAppSettings language={settings.language} platform={storePlatform} />
                    <SettingsDivider />
                  </>}
                  <SettingsRow icon="i" label={appConfig.name} value={text.version(version)} onPress={storePlatform && (() => {
                    void openStorePage(storePlatform).catch(() => {
                      Alert.alert(appConfig.name, storePlatform === 'ios' ? text.storeError.replaceAll('Google Play', 'App Store') : text.storeError);
                    });
                  })} />
                </SettingsGroup>
              </>
            )}
            {page === 'chords' && <ChordsScreen settings={settings} initialChord={returnChord}
              showDetails={offset => pageScroll.current?.scrollTo({ y: offset + space.xl, animated: true })}
              openHarmony={chord => chordFromHarmony ? backFromChord() : openHarmony('chords', chord)}
              openChordTheory={(chord, topic) => { setReturnChord(chord); openTheory(topic, 'chords'); }} />}
            {page === 'harmony' && <HarmonyScreen settings={settings} initialTab={harmonyTab} lookup={harmonyLookup} setLookup={setHarmonyLookup} audio={theoryAudio}
              scrollToTop={() => scrollPath(0, false)}
              openChord={chord => {
                setReturnChord(chord);
                setHarmonyTab('lookup');
                setChordFromHarmony(true);
                setPage('chords');
              }}
              openPractice={step => openLearningStep(step, 'harmony')} />}
            {page === 'capo' && <CapoScreen settings={settings} audio={theoryAudio} />}
            {page === 'chord-practice' && <ChordPracticeScreen settings={settings} sequence={fifthsSequence} />}
            {page === 'fretboard-route' && <>
              {routePreferencesError && <Text accessibilityLiveRegion="polite" style={styles.incorrect}>{text.storageError}</Text>}
              <FretboardRouteScreen settings={settings} routeIndex={routeIndex} preferences={routePreferences}
                wide={wide} settingsOpen={routeSettingsOpen} onCloseSettings={() => setRouteSettingsOpen(false)}
                onPreferences={updateRoutePreferences}
                onSelect={index => { setRouteIndex(index); scrollPath(0, false); }}
                play={pitch => playNote(pitch, settings.noteSound)} stopPlayback={stopNotePlayback} />
            </>}
            {page === 'metronome' && <MetronomeScreen language={settings.language} onDialAdjustingChange={lockMetronomeScroll} />}
            {page === 'guitar-setup' && <>
              <Text style={styles.muted}>{guitarText.setupHint}</Text>
              <Button onPress={() => setPage('guitar-tuning')}>{guitarText.tune}</Button>
              <Button secondary onPress={beginGuitarPractice}>{guitarStartLabel}</Button>
            </>}
            {(page === 'tuner' || page === 'guitar-tuning') && <TunerScreen language={settings.language} />}
            {page === 'guitar-tuning' && <Button onPress={beginGuitarPractice}>{guitarStartLabel}</Button>}
            {page === 'history' && <PracticeHistory settings={settings} ready={ready} revision={practiceRevision}
              learned={learned} onReview={startWeakPractice}
              onPracticePosition={position => start('name', [position])} />}
            {page === 'theory' && <>
              {(theoryTopic === 'intervals' || theoryTopic === 'triads') &&
                <Button secondary onPress={() => openHarmony('theory')}>{harmonyText[settings.language].title}</Button>}
              <TheoryGuide settings={settings} fullAccess={fullAccess.full} wide={wide} topic={theoryTopic} showIndex={showTheoryIndex}
                fifthsSelection={fifthsSelection} onFifthsSelect={setFifthsSelection}
                openFifthsPractice={chords => { setFifthsSequence(chords); setPage('chord-practice'); }}
                openPentatonicPractice={() => openLearningStep('pentatonic', 'theory')}
                boardHeight={Math.max(208, height - insets.top - insets.bottom - 126)}
                onPractice={() => {
                  if (theoryTopic === 'sevenths') {
                    openLearningStep('sevenths', 'theory');
                  } else setPage('theory-practice');
                }}
                openTool={tool => { setTheoryTool(tool); setPage(tool); }}
                onTopicChange={selectTheoryTopic} />
              {(theoryTopic === 'tablature' || theoryTopic === 'staffAndTab') &&
                <Button secondary onPress={() => openMelodyLibrary('theory')}>{melodyText.title}</Button>}
            </>}
            {page === 'map' && <FretboardMap settings={settings} wide={wide} learned={learned} learnedSaving={learnedSaving}
              onMarkLearned={toggleLearned} />}
            {page === 'result' && renderSession()}
          </View>
        </ScrollView>
      )}
      {practiceSettingsSection && <Modal animationType="fade" presentationStyle="fullScreen"
        supportedOrientations={['portrait', 'landscape']} onRequestClose={() => setPracticeSettingsSection(undefined)}>
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.settingsScroll}>
            <View style={[styles.content, styles.settingsContent]}>
              <View style={styles.toolHeader}>
                <ScreenBackButton label={screenBackLabels[settings.language]} onPress={() => setPracticeSettingsSection(undefined)} />
                <Text accessibilityRole="header" style={styles.toolTitle}>{text.practiceSettingsTitle}</Text>
              </View>
              <PracticeSettings settings={settings} fullAccess={fullAccess.full} update={updatePracticeSettings} section={practiceSettingsSection}
                activeGuitar={page === 'quiz' && session?.exercise !== 'name' ? session?.guitar : undefined} />
              {fullAccess.full && <CollapsibleSettingsGroup title={fretboardRouteText[settings.language].title} icon="☆" initiallyExpanded={false}>
                <FretboardRouteSettings language={settings.language} preferences={routePreferences} onChange={updateRoutePreferences} />
                {routePreferencesError && <Text accessibilityLiveRegion="polite" style={styles.incorrect}>{text.storageError}</Text>}
              </CollapsibleSettingsGroup>}
              <Button onPress={() => setPracticeSettingsSection(undefined)}>{text.practiceSettingsDone}</Button>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>}
      {(page === 'home' || page === 'theory-hub' || page === 'history' || page === 'settings') &&
        <PracticeTabs active={page} language={settings.language} ready={ready} onSelect={setPage} />}
      {fullAccess.visible && <FullAccessOffer language={settings.language} access={fullAccess} />}
    </SafeAreaView>
  );
}

function ThemeSettings({ language }: { language: Settings['language'] }) {
  const { preference, changePreference } = useTheme();
  const text = themeTranslations[language];
  return <SettingsGroup title={text.title}>
    <SettingsSegments options={[
      { value: 'system', label: text.system },
      { value: 'light', label: text.light },
      { value: 'dark', label: text.dark },
    ]} value={preference} onChange={changePreference} />
  </SettingsGroup>;
}

export default function App() {
  return <SafeAreaProvider><ThemeProvider><SectionMotionProvider><Trainer /></SectionMotionProvider></ThemeProvider></SafeAreaProvider>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  rotateButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: palette.tint },
  findSettingsGlyph: { color: palette.accent, fontSize: 23, fontWeight: '600' },
  staffToggleOn: { backgroundColor: palette.accent },
  staffToggleIcon: { width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  staffToggleNote: { color: palette.accent, fontSize: 23, lineHeight: 26, fontWeight: '700', includeFontPadding: false },
  staffToggleNoteOn: { color: palette.onAccent },
  staffToggleSlash: { position: 'absolute', alignSelf: 'center', width: 24, height: 2, borderRadius: 1,
    backgroundColor: palette.onAccent, transform: [{ rotate: '-45deg' }] },
  findStaff: { alignSelf: 'center' },
  stringCue: {
    alignSelf: 'center', paddingHorizontal: space.md, paddingVertical: 2, borderRadius: radius.pill,
    backgroundColor: palette.warningSurface,
  },
  stringCueLabel: { ...type.body, color: palette.warning, fontWeight: '700', textAlign: 'center' },
  stringCueNumber: { fontSize: 28, fontWeight: '800' },
  hiddenFindStaff: { opacity: 0 },
  rotateGlyph: { width: 30, height: 30, justifyContent: 'center', alignItems: 'center' },
  phoneOutline: { width: 22, height: 13, borderWidth: 1.8, borderColor: palette.accent, borderRadius: 3 },
  portraitOutline: { width: 13, height: 22 },
  rotateIcon: { position: 'absolute', right: 0, top: -4, color: palette.accent, backgroundColor: palette.tint, fontSize: 15, fontWeight: '600' },
  orientationHint: { alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 10, backgroundColor: palette.tint, borderRadius: radius.sm },
  orientationHintText: { ...type.caption, fontWeight: '500', color: palette.accent },
  questionCount: { ...type.numbers, textAlign: 'center', flex: 1 },
  wideQuestionCount: { flex: 0 },
  exerciseScroll: { padding: space.lg, paddingBottom: space.xl },
  quizContent: { gap: space.md },
  theoryTopicLabel: { flex: 1, gap: 2 },
  theoryOption: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.sm, gap: space.sm, borderRadius: radius.sm },
  theoryGroupLabel: { ...type.caption, fontWeight: '700', color: palette.secondary, paddingHorizontal: space.sm, paddingTop: space.md },
  theoryOptionSelected: { backgroundColor: palette.tint },
  theoryNavigation: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  theoryNavButton: { flex: 1 },
  pathMapHeader: { paddingHorizontal: space.xl, paddingTop: space.sm },
  wideScrollableContent: { maxWidth: '100%', gap: space.xs },
  wideScroll: { flexGrow: 1, paddingHorizontal: 8, paddingVertical: 4 },
  wideContent: { flex: 1, maxWidth: '100%', gap: 4 },
  wideFindControls: { width: '38%', maxWidth: 230, gap: 4 },
  wideFindActionRow: { flexWrap: 'wrap' },
  widePrompt: { flex: 1, fontSize: 16, color: palette.ink, fontWeight: '600', textAlign: 'center' },
  wideBoardRow: { flex: 1, minHeight: 208, flexDirection: 'row', alignItems: 'stretch', gap: 6 },
  wideMapNote: { flexDirection: 'column', justifyContent: 'center', alignItems: 'center', maxWidth: 110, gap: 4 },
  wideNameBoard: { minHeight: compactFretboardMinHeight },
  wideAnswerDock: { flexGrow: 0, flexShrink: 0, maxHeight: '55%' },
  wideAnswerInset: { paddingHorizontal: 8, paddingBottom: 4 },
  wideFooter: { maxHeight: '35%' },
  wideActions: { maxWidth: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  safe: { flex: 1, backgroundColor: palette.background },
  scroll: { padding: space.xl, paddingBottom: 32 },
  homeScroll: { padding: space.lg, paddingBottom: space.md },
  homeContent: { gap: 10 },
  settingsScroll: { padding: space.lg, paddingBottom: space.xl },
  settingsContent: { gap: space.sm },
  content: { width: '100%', maxWidth: 690, alignSelf: 'center', gap: space.md },
  title: { color: palette.ink, ...type.title },
  toolHeader: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  toolTitle: { flex: 1, minWidth: 0, color: palette.ink, ...type.heading },
  summary: { backgroundColor: palette.brand, borderRadius: 20, padding: 22, gap: 8, marginBottom: 8 },
  summaryTitle: { color: palette.onBrand, fontSize: 19, fontWeight: '700' },
  summaryText: { color: palette.gold, fontWeight: '700', letterSpacing: 3 },
  button: { minHeight: 52, justifyContent: 'center', alignItems: 'center', padding: 12, borderRadius: radius.md, backgroundColor: palette.accent },
  buttonText: { ...type.button, color: palette.onAccent },
  secondaryButton: { backgroundColor: palette.tint, borderWidth: 1, borderColor: palette.border },
  secondaryText: { color: palette.ink },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.78 },
  lessonText: { fontSize: 17, lineHeight: 25, color: palette.ink },
  heading: { color: palette.ink, ...type.heading, marginTop: 6 },
  languageOption: { flexDirection: 'row', alignItems: 'center', minHeight: 46, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  languageCheck: { color: palette.accent, fontSize: 20 },
  settingsGrid: { alignSelf: 'stretch', gap: practiceChoiceGap },
  settingsGridRow: { flexDirection: 'row', gap: practiceChoiceGap },
  settingsGridChoice: { minWidth: 0, minHeight: 44, paddingHorizontal: 2 },
  settingsGridChoiceText: { fontSize: 14, textAlign: 'center' },
  choice: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, paddingHorizontal: 10 },
  noteChoiceRow: { flexDirection: 'row', justifyContent: 'center' },
  noteChoiceTile: { flexGrow: 1, minWidth: 0, paddingHorizontal: space.xs, paddingVertical: space.xs, gap: 2 },
  noteChoiceLabel: { fontSize: 18, textAlign: 'center' },
  noteChoiceCaption: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  choiceSelected: { backgroundColor: palette.accent, borderColor: palette.accent },
  choiceText: { color: palette.accent, fontWeight: '700', fontSize: 16 },
  choiceTextLight: { color: palette.onAccent },
  noteColorText: { color: '#FFFFFF' },
  staffChoice: { minHeight: 44, justifyContent: 'center', alignItems: 'center', padding: 3, borderRadius: 10, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  mapNote: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  mapNoteDetails: { flex: 1, gap: space.xs },
  mapLearnedStatus: { ...type.caption, color: palette.success, fontWeight: '700' },
  muted: { color: palette.secondary, ...type.caption },
  quizScroll: { flex: 1 },
  quizHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  noteRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  footer: { maxHeight: '50%', flexShrink: 0, borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  footerInset: { paddingHorizontal: 18, paddingVertical: 8 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hintAction: { flexGrow: 1 },
  track: { height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: palette.track },
  fill: { height: 5, backgroundColor: palette.accent },
  prompt: { color: palette.ink, ...type.heading, textAlign: 'center' },
  feedback: { fontSize: 17, color: palette.success, fontWeight: '700' },
  guitarFeedbackRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  guitarFeedbackLabel: { flexShrink: 1 },
  incorrect: { color: palette.error },
  streakCard: { padding: space.lg, gap: space.md },
  streakHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  streakFlame: { fontSize: 46 },
  streakCount: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 },
  streakUnit: { ...type.body, color: palette.accent, flexShrink: 1 },
  streakNumber: { color: palette.accent, fontSize: 40, fontWeight: '700', ...type.numbers },
  streakWeek: { flexDirection: 'row', alignItems: 'flex-start', gap: 2 },
  streakDay: { flex: 1, minWidth: 0, alignItems: 'center', gap: 5 },
  streakDayLabel: { ...type.caption, color: palette.secondary, textAlign: 'center' },
  streakDayBadge: { width: '90%', maxWidth: 36, aspectRatio: 1, borderRadius: 18, backgroundColor: palette.tint, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  streakDayDone: { backgroundColor: palette.streak },
  streakDayToday: { borderColor: palette.accent, borderWidth: 1.5 },
  streakDayMark: { color: palette.secondary, fontSize: 18, textAlign: 'center' },
  streakRecordIcon: { fontSize: 24 },
  streakRecord: { flex: 1, ...type.body, color: palette.ink },
  result: { padding: 20, borderRadius: 18, backgroundColor: palette.tint, gap: 8 },
  score: { fontSize: 46, fontWeight: '700', ...type.numbers, color: palette.ink },
}));
