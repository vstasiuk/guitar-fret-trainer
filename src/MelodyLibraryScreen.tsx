import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { PathProgress } from './LearningPathScreen';
import { learningPathText } from './learningPathTranslations';
import { melodyLibrary } from './melodyLibrary';
import type { MelodySectionId, MelodySelection } from './melodyLibrary';
import type { Language, Settings } from './music';
import { PathSequencePractice } from './PathSequencePractice';
import type { SequencePhrase } from './pathSequences';
import { pathSequenceText } from './pathSequenceTranslations';
import { themedStyles } from './theme';

type LibraryText = {
  title: string;
  sections: Record<MelodySectionId, string>;
};

export const melodyLibraryText: Record<Language, LibraryText> = {
  uk: { title: 'Бібліотека мелодій', sections: { theme: 'Основна тема' } },
  en: { title: 'Melody library', sections: { theme: 'Main theme' } },
  de: { title: 'Melodiebibliothek', sections: { theme: 'Hauptthema' } },
  fr: { title: 'Bibliothèque de mélodies', sections: { theme: 'Thème principal' } },
  es: { title: 'Biblioteca de melodías', sections: { theme: 'Tema principal' } },
};

type Playback = {
  settings: Settings;
  play: (pitch: number) => void;
  playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined;
  onRestartOnMistakeChange: (enabled: boolean) => void;
};

export function MelodyLibraryScreen({ selection, open, ...playback }: Playback & {
  selection?: MelodySelection;
  open: (selection: MelodySelection) => void;
}) {
  const language = playback.settings.language;
  const t = melodyLibraryText[language];
  const pieces = pathSequenceText[language].pieces;

  if (selection?.section) {
    const { melody, section } = selection;
    return <MelodyPractice key={`${melody.id}:${section.id}`} phrases={section.phrases} {...playback} />;
  }
  if (selection) return <>
    {selection.melody.sections.map(section => <LibraryRow key={section.id} title={t.sections[section.id]}
      onPress={() => open({ melody: selection.melody, section })} />)}
  </>;
  return <>
    {melodyLibrary.map(melody => <LibraryRow key={melody.id} title={pieces[melody.id][0]}
      onPress={() => open({ melody })} />)}
  </>;
}

function MelodyPractice({ phrases, ...playback }: Playback & { phrases: readonly SequencePhrase[] }) {
  const [completed, setCompleted] = useState(0);
  const total = phrases.reduce((count, phrase) => count + phrase.notes.length, 0);
  const t = learningPathText[playback.settings.language];
  return <>
    <PathProgress completed={completed} total={total} label={t.lessonProgress(completed, total)} />
    <PathSequencePractice {...playback} phrases={phrases} onProgress={setCompleted} />
  </>;
}

function LibraryRow({ title, onPress }: { title: string; onPress: () => void }) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <Text style={styles.title}>{title}</Text>
    <Text accessible={false} style={styles.arrow}>›</Text>
  </Pressable>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 52,
    backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: radius.md },
  title: { flex: 1, ...type.body, color: p.ink, fontWeight: '700' },
  arrow: { fontSize: 24, color: p.accent },
  pressed: { opacity: 0.72 },
}));
