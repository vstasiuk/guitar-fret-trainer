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
  firstBar: string;
  unavailable: string;
  sections: Record<MelodySectionId, string>;
};

export const melodyLibraryText: Record<Language, LibraryText> = {
  uk: { title: 'Бібліотека мелодій', firstBar: 'Перший такт', unavailable: 'Ноти й таби ще не додано',
    sections: { intro: 'Вступ', verse: 'Куплет', chorus: 'Приспів', solo: 'Соло', outro: 'Кінцівка', theme: 'Основна тема' } },
  en: { title: 'Melody library', firstBar: 'First bar', unavailable: 'Sheet music and tabs are pending',
    sections: { intro: 'Intro', verse: 'Verse', chorus: 'Chorus', solo: 'Solo', outro: 'Outro', theme: 'Main theme' } },
  de: { title: 'Melodiebibliothek', firstBar: 'Erster Takt', unavailable: 'Noten und Tabs folgen',
    sections: { intro: 'Intro', verse: 'Strophe', chorus: 'Refrain', solo: 'Solo', outro: 'Outro', theme: 'Hauptthema' } },
  fr: { title: 'Bibliothèque de mélodies', firstBar: 'Première mesure', unavailable: 'Partition et tablature à venir',
    sections: { intro: 'Intro', verse: 'Couplet', chorus: 'Refrain', solo: 'Solo', outro: 'Outro', theme: 'Thème principal' } },
  es: { title: 'Biblioteca de melodías', firstBar: 'Primer compás', unavailable: 'Partitura y tablatura pendientes',
    sections: { intro: 'Intro', verse: 'Estrofa', chorus: 'Estribillo', solo: 'Solo', outro: 'Final', theme: 'Tema principal' } },
};

type Playback = {
  settings: Settings;
  play: (pitch: number) => void;
  playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined;
};

export function MelodyLibraryScreen({ selection, open, ...playback }: Playback & {
  selection?: MelodySelection;
  open: (selection: MelodySelection) => void;
}) {
  const language = playback.settings.language;
  const t = melodyLibraryText[language];
  const pieces = pathSequenceText[language].pieces;

  if (selection?.section?.phrases?.length) {
    const { melody, section } = selection;
    return <MelodyPractice key={`${melody.id}:${section.id}`} phrases={selection.section.phrases} {...playback} />;
  }
  if (selection) return <>
    {selection.melody.sections.map(section => {
      const available = !!section.phrases?.length;
      return <LibraryRow key={section.id} title={t.sections[section.id]}
        detail={available ? (section.id === 'intro' ? t.firstBar : undefined) : t.unavailable}
        onPress={available ? () => open({ melody: selection.melody, section }) : undefined} />;
    })}
  </>;
  return <>
    {melodyLibrary.map(melody => <LibraryRow key={melody.id} title={pieces[melody.id][0]} detail={melody.artist}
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

function LibraryRow({ title, detail, onPress }: { title: string; detail?: string; onPress?: () => void }) {
  const styles = useStyles();
  const labels = <View style={styles.labels}>
    <Text style={styles.title}>{title}</Text>
    {detail && <Text style={styles.detail}>{detail}</Text>}
  </View>;
  if (!onPress) return <View style={styles.card}>{labels}</View>;
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    {labels}
    <Text accessible={false} style={styles.arrow}>›</Text>
  </Pressable>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 52,
    backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: radius.md },
  labels: { flex: 1, gap: space.xs },
  title: { ...type.body, color: p.ink, fontWeight: '700' },
  detail: { ...type.caption, color: p.secondary },
  arrow: { fontSize: 24, color: p.accent },
  pressed: { opacity: 0.72 },
}));
