import { StyleSheet, Text, View } from 'react-native';

import { space, type } from './design';
import { positionAt } from './music';
import type { Language } from './music';
import { StaffMeasures } from './StaffNote';
import { themedStyles } from './theme';

const standardDurations = [4, 2, 1, 0.5, 0.25];
const dottedDurations = [3, 1.5];
const referenceNote = positionAt(3, 4);
const beatValues = { 4: '4', 3: '3', 2: '2', 1.5: '1½', 1: '1', 0.5: '½', 0.25: '¼' } as Record<number, string>;

const labels = {
  uk: {
    reference: 'Ноти й паузи в розмірі 4/4', columns: 'Нота ліворуч, пауза праворуч',
    dot: 'Крапка додає половину початкової тривалості ноти або паузи.',
    practice: 'Прослухай такт і рахуй «раз, два-і, три, чотири». На «три» витримай паузу.',
    names: ['Ціла', 'Половинна', 'Чвертна', 'Восьма', 'Шістнадцята', 'Половинна з крапкою', 'Чвертна з крапкою'],
    beats: (n: number) => `${beatValues[n]} ${n === 1 ? 'доля' : 'долі'}`,
  },
  en: {
    reference: 'Notes and rests in 4/4', columns: 'Note on the left, rest on the right',
    dot: 'A dot adds half the original duration of a note or rest.',
    practice: 'Listen and count “one, two-and, three, four”. Stay silent on three.',
    names: ['Whole', 'Half', 'Quarter', 'Eighth', 'Sixteenth', 'Dotted half', 'Dotted quarter'],
    beats: (n: number) => `${beatValues[n]} ${n > 1 ? 'beats' : n === 1 ? 'beat' : 'of a beat'}`,
  },
  de: {
    reference: 'Noten und Pausen im 4/4-Takt', columns: 'Links die Note, rechts die Pause',
    dot: 'Ein Punkt verlängert eine Note oder Pause um die Hälfte ihres ursprünglichen Werts.',
    practice: 'Höre zu und zähle „eins, zwei-und, drei, vier“. Auf drei bleibt es still.',
    names: ['Ganze', 'Halbe', 'Viertel', 'Achtel', 'Sechzehntel', 'Punktierte Halbe', 'Punktierte Viertel'],
    beats: (n: number) => `${beatValues[n]} ${n > 1 ? 'Schläge' : 'Schlag'}`,
  },
  fr: {
    reference: 'Notes et silences en 4/4', columns: 'Note à gauche, silence à droite',
    dot: 'Un point ajoute la moitié de la durée initiale de la note ou du silence.',
    practice: 'Écoute et compte « un, deux-et, trois, quatre ». Garde le silence sur trois.',
    names: ['Ronde / pause', 'Blanche / demi-pause', 'Noire / soupir', 'Croche / demi-soupir',
      'Double croche / quart de soupir', 'Blanche / demi-pause pointée', 'Noire / soupir pointé'],
    beats: (n: number) => `${beatValues[n]} temps`,
  },
  es: {
    reference: 'Notas y silencios en 4/4', columns: 'Nota a la izquierda, silencio a la derecha',
    dot: 'El puntillo añade la mitad de la duración original de una nota o un silencio.',
    practice: 'Escucha y cuenta «uno, dos-y, tres, cuatro». Guarda silencio en el tres.',
    names: ['Redonda', 'Blanca', 'Negra', 'Corchea', 'Semicorchea', 'Blanca con puntillo', 'Negra con puntillo'],
    beats: (n: number) => `${beatValues[n]} ${n > 1 ? 'pulsos' : n === 1 ? 'pulso' : 'de pulso'}`,
  },
};

export function RhythmDurationGuide({ language }: { language: Language }) {
  const styles = useStyles();
  const text = labels[language];

  function example(beats: number, index: number) {
    const caption = `${text.names[index]} · ${text.beats(beats)}`;
    return <View key={beats} style={styles.card}>
      <Text style={styles.body}>{caption}</Text>
      <StaffMeasures notes={[{ position: referenceNote, beats }, { position: null, beats }]} meter="4/4"
        language={language} referenceLabel={`${caption}. ${text.columns}.`} />
    </View>;
  }

  return <>
    <Text accessibilityRole="header" style={styles.heading}>{text.reference}</Text>
    <Text style={styles.body}>{text.columns}</Text>
    <View style={styles.grid}>{standardDurations.map(example)}</View>
    <Text style={styles.body}>{text.dot}</Text>
    <View style={styles.grid}>
      {dottedDurations.map((beats, index) => example(beats, standardDurations.length + index))}
    </View>
    <Text style={styles.body}>{text.practice}</Text>
  </>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  card: { flexBasis: '44%', flexGrow: 1, minWidth: 132, padding: space.sm, gap: space.xs,
    backgroundColor: palette.surface, borderRadius: 10, borderWidth: 1, borderColor: palette.border },
  body: { ...type.body, color: palette.ink },
  heading: { ...type.heading, color: palette.ink },
}));
