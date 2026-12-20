import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cagedForms, cagedShape } from './caged';
import type { CagedName } from './caged';
import { cagedText } from './cagedTranslations';
import { ChordDiagram } from './ChordDiagram';
import { chordDegreeColor, chordDegrees, pitches } from './chords';
import { chordTranslations } from './chordTranslations';
import { radius, space, type } from './design';
import { Fretboard } from './Fretboard';
import { HarmonyChoices, harmonyBoardSettings, useHarmonyStyles } from './HarmonyUI';
import { degreeSemitones, noteAtDegree, pitchClass, spelledPitch } from './intervals';
import { PathButton } from './LearningPathButton';
import { showNoteNames } from './music';
import type { Position, Settings } from './music';

const major = chordDegrees('');
const moveChords = ['A', 'C', 'D'] as const;

export function CagedGuide({ settings, playNote, playChord, openPractice }: {
  settings: Settings;
  playNote?: (pitch: number) => void;
  playChord?: (pitches: number[], arpeggio: boolean) => void;
  openPractice: () => void;
}) {
  const [moveChord, setMoveChord] = useState<CagedName>('A');
  const [form, setForm] = useState<CagedName>('C');
  const styles = useHarmonyStyles();
  const t = cagedText[settings.language];
  const diagramText = chordTranslations[settings.language];
  const move = cagedShape('A', moveChord);
  const chosen = cagedShape(form, 'C');

  function degreeFor(position: Position) {
    return major.find(degree => pitchClass(spelledPitch('C') + degreeSemitones(degree)) === position.note);
  }

  return <>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.title}</Text>
      <Text style={styles.body}>{t.intro}</Text>
      <Text accessibilityRole="header" style={styles.heading}>{t.readTitle}</Text>
      <Text style={styles.body}>{t.read}</Text>
      <Text style={styles.body}>{t.formula}</Text>
      <View style={styles.choices}>
        {major.map((degree, index) => <View key={degree} style={legendStyles.item}>
          <Text style={[legendStyles.degree, { backgroundColor: chordDegreeColor(degree) }]}>{degree}</Text>
          <Text style={styles.body}>{t.legend[index]}</Text>
        </View>)}
      </View>
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.moveTitle}</Text>
      <Text style={styles.body}>{t.move}</Text>
      <HarmonyChoices options={moveChords.map((value, index) => ({ value, label: t.moveExamples[index] }))}
        selected={[moveChord]} onSelect={setMoveChord} />
      <Text accessibilityLiveRegion="polite" style={styles.heading}>{t.form} A · {t.chord} {moveChord}</Text>
      <Text style={styles.body}>{major.map(degree => showNoteNames(noteAtDegree(moveChord, degree), settings.language)).join(' · ')}</Text>
      <ChordDiagram shape={move.shape} fretLabel={diagramText.fret} degrees={move.degrees} />
      {playChord && <PathButton secondary onPress={() => playChord(pitches(move.shape), false)}>{t.listen}</PathButton>}
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.compareTitle}</Text>
      <Text style={styles.body}>{t.compare}</Text>
      <HarmonyChoices options={cagedForms.map(({ name: value }) => ({ value, label: value }))}
        selected={[form]} onSelect={setForm} />
      <Text accessibilityLiveRegion="polite" style={styles.heading}>{t.form} {form} · {t.frets} {chosen.first}–{chosen.last}</Text>
      <Text style={styles.body}>{t.formTips[cagedForms.findIndex(({ name }) => name === form)]}</Text>
      <ChordDiagram shape={chosen.shape} fretLabel={diagramText.fret} degrees={chosen.degrees} />
      {playChord && <View style={styles.choices}>
        <PathButton secondary onPress={() => playChord(pitches(chosen.shape), false)}>{t.listen}</PathButton>
        <PathButton secondary onPress={() => playChord(pitches(chosen.shape), true)}>{t.arpeggio}</PathButton>
      </View>}
      <Fretboard settings={{ ...harmonyBoardSettings(settings), last: 13 }} example={chosen.positions}
        focusFret={chosen.first} labelFor={position => {
          const degree = degreeFor(position);
          return degree ? degree + ' ' + noteAtDegree('C', degree) : '';
        }} colorFor={position => {
          const degree = degreeFor(position);
          return degree ? chordDegreeColor(degree) : undefined;
        }} onSelect={playNote ? position => playNote(position.pitch) : undefined} />
      <Text style={styles.secondary}>{t.tryNotes}</Text>
    </View>
    <PathButton onPress={openPractice}>{t.practice}</PathButton>
  </>;
}

const legendStyles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 34 },
  degree: { ...type.caption, color: '#FFFFFF', fontWeight: '700', borderRadius: radius.sm,
    paddingHorizontal: space.sm, paddingVertical: space.xs },
});
