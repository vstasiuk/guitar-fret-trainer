import { useState } from 'react';
import { Text, View } from 'react-native';
import { ChordDiagram } from './ChordDiagram';
import { chordDegrees, chordNotes, chordShapeDegrees, getCatalog, pitches } from './chords';
import { chordTranslations } from './chordTranslations';
import { HarmonyChoices, useHarmonyStyles } from './HarmonyUI';
import { degreeSemitones } from './intervals';
import { PathButton } from './LearningPathButton';
import { metronomeTranslations } from './metronomeTranslations';
import { showNoteNames } from './music';
import type { Language } from './music';
import { seventhTypes } from './sevenths';
import type { SeventhType } from './sevenths';
import { seventhText } from './seventhTranslations';

type ExampleType = SeventhType | '';

// Open C and the lowest available C shapes share the same bass register.
const rootPitch = 48;
const symbols = ['', ...seventhTypes] as const;

function example(id: string) {
  const chord = getCatalog().find(value => value.id === id)!;
  return { chord, shape: chord.shapes[0] };
}

export function SeventhChordGuide({ language, playing, stopPlayback, playChord, playSequence }: {
  language: Language;
  playing: boolean;
  stopPlayback: () => void;
  playChord?: (pitches: number[]) => void;
  playSequence?: (notes: (number | number[])[], beats: number) => void;
}) {
  const styles = useHarmonyStyles();
  const t = seventhText[language];
  const [selected, setSelected] = useState<ExampleType>('');
  const { chord, shape } = example('C' + selected);
  const degrees = chordDegrees(selected);
  const notes = chordNotes(chord);
  const names = notes.map(note => showNoteNames(note, language));
  const symbol = (suffix: ExampleType) => 'C' + suffix.replace('b', '♭');
  const stop = metronomeTranslations[language].stop;
  return <>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.compare}</Text>
      <Text style={styles.body}>{t.compareHint}</Text>
      <HarmonyChoices options={symbols.map(value => ({ value, label: symbol(value) }))} selected={[selected]}
        onSelect={value => {
          setSelected(value);
          if (playing) stopPlayback();
        }} />
      <Text accessibilityLiveRegion="polite" style={styles.heading}>
        {symbol(selected)}{selected && ' · ' + t.names[selected]}
      </Text>
      {degrees.map((degree, index) => <Text key={degree} style={styles.body}>{degree} · {names[index]}</Text>)}
      {!!selected && <Text style={styles.secondary}>{t.explanations[selected]}</Text>}
      <ChordDiagram shape={shape} fretLabel={chordTranslations[language].fret} degrees={chordShapeDegrees(chord, shape)} />
      {playChord && <PathButton secondary onPress={() => playChord(pitches(shape))}>
        {chordTranslations[language].play} {symbol(selected)}
      </PathButton>}
      {playSequence && <PathButton secondary onPress={() => playSequence(degrees.map(degree => rootPitch + degreeSemitones(degree)), 1)}>
        {playing ? stop : t.arpeggio}
      </PathButton>}
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.resolutionTitle}</Text>
      <Text style={styles.body}>{t.resolution}</Text>
      <Text style={styles.body}>{showNoteNames('B', language)} → {showNoteNames('C', language)}</Text>
      <Text style={styles.body}>{showNoteNames('F', language)} → {showNoteNames('E', language)}</Text>
      {playChord && playSequence && <PathButton secondary
        onPress={() => playSequence([pitches(example('G7').shape), pitches(example('C').shape)], 2)}>
        {playing ? stop : '♪ G7 → C'}
      </PathButton>}
    </View>
  </>;
}
