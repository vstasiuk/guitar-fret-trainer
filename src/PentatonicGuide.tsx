import { useState } from 'react';
import { Text, View } from 'react-native';
import { chordDegreeColor } from './chords';
import { Fretboard } from './Fretboard';
import { HarmonyChoices, harmonyBoardSettings, useHarmonyStyles } from './HarmonyUI';
import { PathButton } from './LearningPathButton';
import { positionKey } from './music';
import type { Settings } from './music';
import { pentatonicBoxes, pentatonicDegrees, pentatonicSharedNotes, pentatonicTone } from './pentatonic';
import { pentatonicText } from './pentatonicTranslations';

export function PentatonicGuide({ settings, play, openPractice }: {
  settings: Settings;
  play?: (pitch: number) => void;
  openPractice: () => void;
}) {
  const styles = useHarmonyStyles();
  const t = pentatonicText[settings.language];
  const [box, setBox] = useState(0);
  const [previous, setPrevious] = useState<number>();
  const notes = pentatonicBoxes[box];
  const shared = previous !== undefined && Math.abs(box - previous) === 1 ? pentatonicSharedNotes(box, previous) : undefined;
  const frets = notes.map(({ fret }) => fret);
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.heading}>{t.map}</Text>
    <HarmonyChoices options={pentatonicBoxes.map((_, i) => ({ value: String(i), label: String(i + 1) }))}
      selected={[String(box)]} onSelect={value => {
        const next = Number(value);
        if (next === box) return;
        setPrevious(box);
        setBox(next);
      }} />
    <View style={styles.choices}>
      {pentatonicDegrees.map(({ name, degree }) => <Text key={degree} style={styles.body}>{name} {degree}</Text>)}
    </View>
    <Text style={styles.secondary}>{t.root} · ○ {t.shared}</Text>
    <Fretboard settings={{ ...harmonyBoardSettings(settings), first: Math.min(...frets), last: Math.max(...frets) }}
      example={notes} onSelect={play ? position => play(position.pitch) : undefined}
      labelFor={position => (shared?.has(positionKey(position)) ? '○ ' : '') + (pentatonicTone(position)?.name ?? '')}
      colorFor={position => {
        const tone = pentatonicTone(position);
        return tone ? chordDegreeColor(tone.degree) : undefined;
      }} />
    <Text style={styles.body}>{t.overlap}</Text>
    <PathButton onPress={openPractice}>{t.practice}</PathButton>
  </View>;
}
