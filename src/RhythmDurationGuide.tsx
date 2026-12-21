import { useState } from 'react';
import type { ComponentProps } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { space, type } from './design';
import { PathButton } from './LearningPathButton';
import { positionAt } from './music';
import type { Language } from './music';
import { StaffMeasures } from './StaffNote';
import { themedStyles } from './theme';

const standardDurations = [4, 2, 1, 0.5, 0.25];
const dottedDurations = [3, 1.5];
const referenceNote = positionAt(3, 4);
const zoom = 5 / 3;
type ScoreProps = ComponentProps<typeof StaffMeasures>;
const connectedExamples: ReadonlyArray<ScoreProps['notes']> = [
  [{ position: referenceNote, beats: 0.5, joinNext: 'beam' }, { position: referenceNote, beats: 0.5 }],
  Array.from({ length: 4 }, (_, i) => ({
    position: referenceNote, beats: 0.25, joinNext: i < 3 ? 'beam' : undefined,
  })),
  [{ position: referenceNote, beats: 1, joinNext: 'tie' }, { position: referenceNote, beats: 1 }],
];
const beatValues = { 4: '4', 3: '3', 2: '2', 1.5: '1½', 1: '1', 0.5: '½', 0.25: '¼' } as Record<number, string>;

const labels = {
  uk: {
    zoomHint: "Торкнися нотного стану, щоб збільшити його.", enlarge: "Збільшити нотний стан", close: "Закрити", practiceTitle: "Ритмічна вправа",
    connected: "З’єднані ноти",
    beams: "Спільне ребро замінює прапорці. Дві восьмі або чотири шістнадцяті разом займають одну долю в 4/4.",
    joinedNames: ["Дві восьмі · одне ребро", "Чотири шістнадцяті · два ребра", "Дві чверті під лігою · 2 долі"],
    tie: "Ліга тривалості з’єднує ноти однакової висоти. Зіграй першу й тримай звук протягом обох долей.",
    reference: 'Ноти й паузи в розмірі 4/4', columns: 'Нота ліворуч, пауза праворуч',
    dot: 'Крапка додає половину початкової тривалості ноти або паузи.',
    practice: 'Прослухай такт і рахуй «раз, два-і, три, чотири». На «три» витримай паузу.',
    names: ['Ціла', 'Половинна', 'Чвертна', 'Восьма', 'Шістнадцята', 'Половинна з крапкою', 'Чвертна з крапкою'],
    beats: (n: number) => `${beatValues[n]} ${n === 1 ? 'доля' : 'долі'}`,
  },
  en: {
    zoomHint: "Tap a staff to enlarge it.", enlarge: "Enlarge staff", close: "Close", practiceTitle: "Rhythm exercise",
    connected: "Beams and ties",
    beams: "A beam replaces flags. Two eighth notes or four sixteenth notes take one beat in 4/4.",
    joinedNames: ["Two eighth notes · one beam", "Four sixteenth notes · two beams", "Two tied quarter notes · 2 beats"],
    tie: "A tie joins notes of the same pitch. Play the first note and hold it for both beats.",
    reference: 'Notes and rests in 4/4', columns: 'Note on the left, rest on the right',
    dot: 'A dot adds half the original duration of a note or rest.',
    practice: 'Listen and count “one, two-and, three, four”. Stay silent on three.',
    names: ['Whole', 'Half', 'Quarter', 'Eighth', 'Sixteenth', 'Dotted half', 'Dotted quarter'],
    beats: (n: number) => `${beatValues[n]} ${n > 1 ? 'beats' : n === 1 ? 'beat' : 'of a beat'}`,
  },
  de: {
    zoomHint: "Tippe auf das Notensystem, um es zu vergrößern.", enlarge: "Notensystem vergrößern", close: "Schließen", practiceTitle: "Rhythmusübung",
    connected: "Balken und Haltebögen",
    beams: "Balken ersetzen Fähnchen. Zwei Achtel oder vier Sechzehntel dauern im 4/4-Takt einen Schlag.",
    joinedNames: ["Zwei Achtel · ein Balken", "Vier Sechzehntel · zwei Balken", "Zwei gebundene Viertel · 2 Schläge"],
    tie: "Ein Haltebogen verbindet Noten gleicher Tonhöhe. Spiele die erste Note und halte sie zwei Schläge lang.",
    reference: 'Noten und Pausen im 4/4-Takt', columns: 'Links die Note, rechts die Pause',
    dot: 'Ein Punkt verlängert eine Note oder Pause um die Hälfte ihres ursprünglichen Werts.',
    practice: 'Höre zu und zähle „eins, zwei-und, drei, vier“. Auf drei bleibt es still.',
    names: ['Ganze', 'Halbe', 'Viertel', 'Achtel', 'Sechzehntel', 'Punktierte Halbe', 'Punktierte Viertel'],
    beats: (n: number) => `${beatValues[n]} ${n > 1 ? 'Schläge' : 'Schlag'}`,
  },
  fr: {
    zoomHint: "Touche une portée pour l’agrandir.", enlarge: "Agrandir la portée", close: "Fermer", practiceTitle: "Exercice de rythme",
    connected: "Ligatures et liaisons",
    beams: "Les ligatures remplacent les crochets. Deux croches ou quatre doubles croches valent un temps en 4/4.",
    joinedNames: ["Deux croches · une barre", "Quatre doubles croches · deux barres", "Deux noires liées · 2 temps"],
    tie: "Une liaison de prolongation relie deux notes de même hauteur. Joue la première et tiens-la deux temps.",
    reference: 'Notes et silences en 4/4', columns: 'Note à gauche, silence à droite',
    dot: 'Un point ajoute la moitié de la durée initiale de la note ou du silence.',
    practice: 'Écoute et compte « un, deux-et, trois, quatre ». Garde le silence sur trois.',
    names: ['Ronde / pause', 'Blanche / demi-pause', 'Noire / soupir', 'Croche / demi-soupir',
      'Double croche / quart de soupir', 'Blanche / demi-pause pointée', 'Noire / soupir pointé'],
    beats: (n: number) => `${beatValues[n]} temps`,
  },
  es: {
    zoomHint: "Toca un pentagrama para ampliarlo.", enlarge: "Ampliar el pentagrama", close: "Cerrar", practiceTitle: "Ejercicio de ritmo",
    connected: "Barras y ligaduras",
    beams: "Las barras sustituyen a los corchetes. Dos corcheas o cuatro semicorcheas duran un pulso en 4/4.",
    joinedNames: ["Dos corcheas · una barra", "Cuatro semicorcheas · dos barras", "Dos negras ligadas · 2 pulsos"],
    tie: "La ligadura de prolongación une notas de la misma altura. Toca la primera y mantenla durante los dos pulsos.",
    reference: 'Notas y silencios en 4/4', columns: 'Nota a la izquierda, silencio a la derecha',
    dot: 'El puntillo añade la mitad de la duración original de una nota o un silencio.',
    practice: 'Escucha y cuenta «uno, dos-y, tres, cuatro». Guarda silencio en el tres.',
    names: ['Redonda', 'Blanca', 'Negra', 'Corchea', 'Semicorchea', 'Blanca con puntillo', 'Negra con puntillo'],
    beats: (n: number) => `${beatValues[n]} ${n > 1 ? 'pulsos' : n === 1 ? 'pulso' : 'de pulso'}`,
  },
};

export function ZoomableRhythmStaff({ title, ...score }: ScoreProps & { title?: string }) {
  const styles = useStyles();
  const text = labels[score.language];
  const [open, setOpen] = useState(false);
  const [scoreHeight, setScoreHeight] = useState(0);
  const caption = title ?? text.practiceTitle;
  const close = () => setOpen(false);

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${text.enlarge}. ${score.referenceLabel ?? caption}`}
      onPress={() => setOpen(true)} style={({ pressed }) => pressed && styles.pressed}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <StaffMeasures {...score} />
      </View>
    </Pressable>
    {open && <Modal visible animationType="fade" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} onRequestClose={close}>
      <SafeAreaView style={styles.modal}>
        <ScrollView contentContainerStyle={styles.modalContent}>
          <Text accessibilityRole="header" style={styles.heading}>{caption}</Text>
          <View style={{ minHeight: scoreHeight * zoom }}>
            <View style={styles.zoomedScore} onLayout={event => setScoreHeight(event.nativeEvent.layout.height)}>
              <StaffMeasures {...score} />
            </View>
          </View>
          <PathButton secondary onPress={close}>{text.close}</PathButton>
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}

export function RhythmDurationGuide({ language }: { language: Language }) {
  const styles = useStyles();
  const text = labels[language];

  function example(beats: number, index: number) {
    const caption = `${text.names[index]} · ${text.beats(beats)}`;
    return <View key={beats} style={[styles.card, styles.gridCard]}>
      <Text style={styles.body}>{caption}</Text>
      <ZoomableRhythmStaff title={caption} notes={[{ position: referenceNote, beats }, { position: null, beats }]}
        meter="4/4" language={language} referenceLabel={`${caption}. ${text.columns}.`} />
    </View>;
  }

  return <>
    <Text accessibilityRole="header" style={styles.heading}>{text.reference}</Text>
    <Text style={styles.body}>{text.columns}. {text.zoomHint}</Text>
    <View style={styles.grid}>{standardDurations.map(example)}</View>
    <Text style={styles.body}>{text.dot}</Text>
    <View style={styles.grid}>
      {dottedDurations.map((beats, index) => example(beats, standardDurations.length + index))}
    </View>
    <Text accessibilityRole="header" style={styles.heading}>{text.connected}</Text>
    <Text style={styles.body}>{text.beams}</Text>
    {connectedExamples.map((notes, index) => <View key={index} style={styles.card}>
      <Text style={styles.body}>{text.joinedNames[index]}</Text>
      <ZoomableRhythmStaff title={text.joinedNames[index]} notes={notes} meter="4/4" language={language}
        referenceLabel={text.joinedNames[index]} />
    </View>)}
    <Text style={styles.body}>{text.tie}</Text>
    <Text style={styles.body}>{text.practice}</Text>
  </>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  gridCard: { flexBasis: '44%', flexGrow: 1, minWidth: 132 },
  card: { padding: space.sm, gap: space.xs,
    backgroundColor: palette.surface, borderRadius: 10, borderWidth: 1, borderColor: palette.border },
  modal: { flex: 1, backgroundColor: palette.background },
  modalContent: { flexGrow: 1, justifyContent: 'center', padding: space.lg, gap: space.lg, width: '100%', maxWidth: 720, alignSelf: 'center' },
  zoomedScore: { width: '60%', transformOrigin: 'top left', transform: [{ scale: zoom }] },
  pressed: { opacity: 0.7 },
  body: { ...type.body, color: palette.ink },
  heading: { ...type.heading, color: palette.ink },
}));
