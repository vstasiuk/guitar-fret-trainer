import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { PathProgress } from './LearningPathScreen';
import { melodyLibrary } from './melodyLibrary';
import type { Language, Settings } from './music';
import { PathSequencePractice } from './PathSequencePractice';
import type { SequencePhrase, SequenceWork } from './pathSequences';
import { pathSequenceText } from './pathSequenceTranslations';
import { themedStyles } from './theme';

type LibraryText = {
  title: string;
  melodies: string;
};

export const melodyLibraryText: Record<Language, LibraryText> = {
  uk: { title: 'Бібліотека мелодій', melodies: 'Мелодії' },
  en: { title: 'Melody library', melodies: 'Melodies' },
  de: { title: 'Melodiebibliothek', melodies: 'Melodien' },
  fr: { title: 'Bibliothèque de mélodies', melodies: 'Mélodies' },
  es: { title: 'Biblioteca de melodías', melodies: 'Melodías' },
};

type Playback = {
  settings: Settings;
  play: (pitch: number) => void;
  playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined;
  onRestartOnMistakeChange: (enabled: boolean) => void;
};

export function MelodyLibraryScreen({ selection, open, ...playback }: Playback & {
  selection?: SequenceWork;
  open: (selection: SequenceWork) => void;
}) {
  const language = playback.settings.language;
  const t = melodyLibraryText[language];
  const sequenceText = pathSequenceText[language];
  const styles = useStyles();

  if (selection) return <MelodyPractice key={selection.id} phrases={selection.phrases} {...playback} />;
  const groups = [
    { title: t.melodies, works: melodyLibrary.melodies },
    { title: sequenceText.steps.etudes[0], works: melodyLibrary.etudes },
  ];
  return <>{groups.map(group => <View key={group.title} style={styles.group}>
    <Text accessibilityRole="header" style={styles.heading}>{group.title}</Text>
    {group.works.map(work => <LibraryRow key={work.id} title={sequenceText.pieces[work.id][0]}
      detail={`${sequenceText.difficulty[work.level - 1]} · ${sequenceText.phraseCount(work.phrases.length)}`}
      onPress={() => open(work)} />)}
  </View>)}</>;

}

function MelodyPractice({ phrases, ...playback }: Playback & { phrases: readonly SequencePhrase[] }) {
  const [completed, setCompleted] = useState(0);
  const total = phrases.length;
  const t = pathSequenceText[playback.settings.language];
  return <>
    <PathProgress completed={completed} total={total} label={t.phrasesDone(completed, total)} />
    <PathSequencePractice {...playback} phrases={phrases} onProgress={setCompleted} />
  </>;
}

function LibraryRow({ title, detail, onPress }: { title: string; detail?: string; onPress: () => void }) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <View style={styles.rowText}>
      <Text style={styles.title}>{title}</Text>
      {detail && <Text style={styles.detail}>{detail}</Text>}
    </View>
    <Text accessible={false} style={styles.arrow}>›</Text>
  </Pressable>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  group: { gap: space.sm },
  heading: { ...type.heading, color: p.ink },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 52,
    backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: radius.md },
  rowText: { flex: 1, gap: space.xs },
  title: { ...type.body, color: p.ink, fontWeight: '700' },
  detail: { ...type.caption, color: p.secondary },
  arrow: { fontSize: 24, color: p.accent },
  pressed: { opacity: 0.72 },
}));
