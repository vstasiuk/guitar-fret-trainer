import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { chordDegrees, chordFormulas, chordName, getCatalog, matchingChords, pitches, roots } from './chords';
import type { ChordSuffix } from './chords';
import { chordTranslations } from './chordTranslations';
import { radius, space, type } from './design';
import { Fretboard } from './Fretboard';
import { positionsForPitch, practiceChordTypes } from './harmonyPractice';
import { harmonyText, intervalName } from './harmonyTranslations';
import { ascendingInterval, degreeSemitones, intervalDegrees, noteAtDegree, spelledPitch } from './intervals';
import { PathButton } from './LearningPathButton';
import { noteLabel, showNoteNames, strings } from './music';
import type { Settings } from './music';
import { SettingsSegments } from './settingsUI';
import { themedStyles } from './theme';

export type HarmonyAudio = {
  play: (pitch: number) => Promise<void>;
  playChord?: (pitches: number[], arpeggio: boolean) => Promise<void>;
  stop: () => Promise<void>;
};

const sharpNotes = roots.map((_, pitch) => noteLabel(pitch, 'sharp'));
const spelledNotes = sharpNotes.flatMap((note, pitch) => {
  const flat = noteLabel(pitch, 'flat');
  return flat === note ? [note] : [note, flat];
});

export function HarmonyChoices<T extends string>({ options, selected, onSelect }: {
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onSelect: (value: T) => void;
}) {
  const styles = useHarmonyStyles();
  return <View style={styles.choices}>
    {options.map(({ value, label }) => {
      const active = selected.includes(value);
      return <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: active }}
        onPress={() => onSelect(value)} style={[styles.chip, active && styles.selected]}>
        <Text style={active ? styles.selectedLabel : styles.body}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

export function harmonyBoardSettings(settings: Settings): Settings {
  return { ...settings, mode: 'advanced', first: 0, last: 12, strings: strings.map(({ number }) => number) };
}

function suffixLabel(suffix: ChordSuffix, settings: Settings) {
  const index = practiceChordTypes.findIndex(type => type === suffix);
  return index < 0 ? suffix.replace('b', '♭') : harmonyText[settings.language].qualities[index];
}

function chordSymbol(root: string, suffix: ChordSuffix) {
  return root + (suffix === 'aug' ? '+' : suffix.replace('b', '♭'));
}

export type HarmonyLookupState = {
  kind: 'intervals' | 'chords';
  direction: 'forward' | 'reverse';
  root: string;
  second: string;
  octave: boolean;
  degree: string;
  suffix: ChordSuffix;
  selectedNotes: string[];
};

export function initialHarmonyLookup(chordId?: string, flat = false): HarmonyLookupState {
  const chord = chordId ? getCatalog().find(({ id }) => id === chordId) : undefined;
  return {
    kind: chord ? 'chords' : 'intervals',
    direction: 'forward',
    root: chord ? noteLabel(chord.root, flat ? 'flat' : 'sharp') : 'A',
    second: 'C',
    octave: false,
    degree: '♭3',
    suffix: chord?.suffix ?? 'm',
    selectedNotes: [],
  };
}

export function HarmonyScreen({ settings, initialTab, lookup, setLookup, audio, openChord, openPractice, scrollToTop }: {
  settings: Settings;
  initialTab: 'theory' | 'lookup';
  lookup: HarmonyLookupState;
  setLookup: Dispatch<SetStateAction<HarmonyLookupState>>;
  audio?: HarmonyAudio;
  openChord: (id: string) => void;
  openPractice: () => void;
  scrollToTop: () => void;
}) {
  const { language } = settings;
  const t = harmonyText[language];
  const styles = useHarmonyStyles();
  const [tab, setTab] = useState(initialTab);
  const [audioError, setAudioError] = useState(false);
  useEffect(() => () => { void audio?.stop().catch(() => {}); }, [audio]);

  function play(action: () => Promise<void>) {
    setAudioError(false);
    void action().catch(() => setAudioError(true));
  }
  function selectTab(next: typeof tab) {
    if (next === tab) return;
    setTab(next);
    scrollToTop();
  }
  return <>
    <SettingsSegments value={tab} onChange={selectTab} options={[
      { value: 'theory', label: t.theory }, { value: 'lookup', label: t.lookup },
    ]} />
    {tab === 'theory' ? <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{t.intervals}</Text>
        <Text style={styles.body}>{t.intervalLesson}</Text>
        {intervalDegrees.map(degree => <View key={degree} style={styles.line}>
          <Text style={styles.body}>{intervalName(degree, language)} · {degree}</Text>
          <Text style={styles.secondary}>{degreeSemitones(degree)}</Text>
        </View>)}
        <Text style={styles.secondary}>{t.semitones}</Text>
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{t.chords}</Text>
        <Text style={styles.body}>{t.chordLesson}</Text>
        {practiceChordTypes.map(suffix => {
          const name = chordSymbol('A', suffix);
          const chord = audio?.playChord && getCatalog().find(({ id }) => id === 'A' + suffix);
          return <View key={suffix} style={styles.example}>
            <Text style={styles.body}>{name} · {suffixLabel(suffix, settings)} · {chordDegrees(suffix).join('–')}</Text>
            {chord && <PathButton secondary onPress={() => play(() => audio!.playChord!(pitches(chord.shapes[0]), false))}>
              {t.listen} {name}
            </PathButton>}
          </View>;
        })}
      </View>
      <PathButton onPress={() => selectTab('lookup')}>{t.lookup}</PathButton>
    </> : <HarmonyLookup settings={settings} lookup={lookup} setLookup={setLookup} playNote={audio ? pitch => play(() => audio.play(pitch)) : undefined} openChord={openChord} />}
    {audioError && <Text accessibilityLiveRegion="polite" style={styles.secondary}>{chordTranslations[language].unavailable}</Text>}
    <PathButton secondary onPress={openPractice}>{t.practice}</PathButton>
  </>;
}

function HarmonyLookup({ settings, lookup, setLookup, playNote, openChord }: {
  settings: Settings;
  lookup: HarmonyLookupState;
  setLookup: Dispatch<SetStateAction<HarmonyLookupState>>;
  playNote?: (pitch: number) => void;
  openChord: (id: string) => void;
}) {
  const { language } = settings;
  const t = harmonyText[language];
  const styles = useHarmonyStyles();
  const { kind, direction, root, second, octave, degree, suffix, selectedNotes } = lookup;
  function change<Key extends keyof HarmonyLookupState>(key: Key, value: HarmonyLookupState[Key]) {
    setLookup(previous => ({ ...previous, [key]: value }));
  }
  const noteOptions = spelledNotes.map(note => ({ value: note, label: note }));
  const flat = settings.notation === 'flat';
  const chromatic = roots.map((_, pitch) => noteLabel(pitch, flat ? 'flat' : 'sharp'));
  const reverse = direction === 'reverse';
  const interval = reverse ? ascendingInterval(root, second, octave) : { degree, semitones: degreeSemitones(degree) };
  const intervalNote = reverse ? second : noteAtDegree(root, degree);
  // Keep the reference between A2 and G♯3 so every interval fits on frets 0–12.
  const fromPitch = 45 + (spelledPitch(root) + 3) % 12;
  const toPitch = fromPitch + interval.semitones;
  const fromPositions = positionsForPitch(fromPitch, true);
  const toPositions = positionsForPitch(toPitch, true);
  const chosenChord = roots[spelledPitch(root)] + suffix;
  const chordNotes = chordDegrees(suffix).map(value => noteAtDegree(root, value));
  const noteNames = (notes: string[]) => notes.map(note => showNoteNames(note, language)).join(' · ');
  const intervalPositions = fromPitch === toPitch ? fromPositions : [...fromPositions, ...toPositions];
  const matches = kind === 'chords' && reverse && selectedNotes.length > 1
    ? matchingChords(selectedNotes.map(spelledPitch)) : undefined;
  return <>
    <SettingsSegments value={kind} onChange={value => change('kind', value)} options={[
      { value: 'intervals', label: t.intervals }, { value: 'chords', label: t.chords },
    ]} />
    <SettingsSegments value={direction} onChange={value => change('direction', value)} options={[
      { value: 'forward', label: t.forward }, { value: 'reverse', label: t.reverse },
    ]} />
    {!(kind === 'chords' && reverse) && <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{kind === 'intervals' && reverse ? t.from : t.root}</Text>
      <HarmonyChoices options={noteOptions} selected={[root]} onSelect={value => change('root', value)} />
    </View>}
    {kind === 'intervals' ? <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{reverse ? t.to : t.intervals}</Text>
        {reverse ? <>
          <HarmonyChoices options={noteOptions} selected={[second]} onSelect={value => change('second', value)} />
          {root === second && <HarmonyChoices options={[{ value: '8', label: t.octave }]}
            selected={octave ? ['8'] : []} onSelect={() => change('octave', !octave)} />}
        </> : <HarmonyChoices options={intervalDegrees.map(value => ({ value, label: intervalName(value, language) }))}
          selected={[degree]} onSelect={value => change('degree', value)} />}
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>{noteNames([root, intervalNote])}</Text>
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {intervalName(interval.degree, language)} · {t.semitones.toLowerCase()} {interval.semitones}
        </Text>
        <Text style={styles.secondary}>{t.positions}</Text>
        <Fretboard settings={harmonyBoardSettings(settings)} example={intervalPositions}
          labelFor={position => position.pitch === fromPitch ? root : intervalNote}
          onSelect={playNote ? position => playNote(position.pitch) : undefined} />
      </View>
    </> : reverse ? <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.pickNotes}</Text>
      <HarmonyChoices options={chromatic.map(note => ({ value: note, label: note }))}
        selected={selectedNotes} onSelect={note => change('selectedNotes', selectedNotes.includes(note)
          ? selectedNotes.filter(value => value !== note) : [...selectedNotes, note])} />
      {matches && (matches.length ? matches.map(match => {
          const symbol = chordName(match, flat).replace('#', '♯').replace(/b/g, '♭');
          return <PathButton key={match.root + match.suffix} secondary onPress={() => openChord(roots[match.root] + match.suffix)}>
            {symbol} · {chordDegrees(match.suffix).join('–')}
          </PathButton>;
        }) : <Text accessibilityLiveRegion="polite" style={styles.secondary}>{t.noMatch}</Text>)}
    </View> : <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{t.type}</Text>
        <HarmonyChoices options={chordFormulas.map(([value]) => ({ value, label: suffixLabel(value, settings) }))}
          selected={[suffix]} onSelect={value => change('suffix', value)} />
      </View>
      <View style={styles.card}>
        <Text accessibilityLiveRegion="polite" style={styles.heading}>{chordSymbol(root, suffix)} · {chordDegrees(suffix).join('–')}</Text>
        <Text style={styles.body}>{noteNames(chordNotes)}</Text>
        <PathButton onPress={() => openChord(chosenChord)}>{t.openChord}</PathButton>
      </View>
    </>}
  </>;
}

export const useHarmonyStyles = themedStyles(p => StyleSheet.create({
  card: { backgroundColor: p.surface, borderColor: p.border, borderWidth: 1, borderRadius: radius.lg, padding: space.md, gap: space.sm },
  heading: { ...type.heading, color: p.ink },
  body: { ...type.body, color: p.ink },
  secondary: { ...type.caption, color: p.secondary },
  good: { ...type.body, color: p.success },
  error: { ...type.body, color: p.error },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  chip: { minHeight: 44, minWidth: 44, paddingHorizontal: space.sm, paddingVertical: space.xs, justifyContent: 'center', alignItems: 'center', borderRadius: radius.sm, backgroundColor: p.tint },
  selected: { backgroundColor: p.accent },
  selectedLabel: { ...type.body, color: p.onAccent },
  example: { gap: space.xs, borderTopColor: p.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.sm },
  modal: { flex: 1, backgroundColor: p.background },
  scroll: { padding: space.md, gap: space.md },
}));
