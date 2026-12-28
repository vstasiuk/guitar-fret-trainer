import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import type { HarmonyAudio } from './HarmonyScreen';
import { listImportedMelodies, saveImportedMelody } from './importedMelodyStorage';
import { PathButton } from './LearningPathButton';
import { PathProgress } from './LearningPathScreen';
import { melodyLibrary } from './melodyLibrary';
import type { Language, Settings } from './music';
import { maxMusicXmlBytes, MusicXmlImportError, parseMusicXml } from './musicXml';
import type { ImportedMelody, MusicXmlIssue } from './musicXml';
import { musicXmlText } from './musicXmlTranslations';
import { PathSequencePractice } from './PathSequencePractice';
import type { SequencePhrase, SequenceWork } from './pathSequences';
import { pathSequenceText } from './pathSequenceTranslations';
import { SettingsChevron } from './settingsUI';
import { SongButton, SongLibrary, songLibraryTitle } from './SongLibraryScreen';
import type { SongSelection } from './SongLibraryScreen';
import { themedStyles } from './theme';

type LibraryText = {
  title: string;
  melodies: string;
  scores: string;
};

export const melodyLibraryText: Record<Language, LibraryText> = {
  uk: { title: 'Бібліотека мелодій', melodies: 'Мелодії', scores: 'Мелодії й етюди' },
  en: { title: 'Melody library', melodies: 'Melodies', scores: 'Melodies and études' },
  de: { title: 'Melodiebibliothek', melodies: 'Melodien', scores: 'Melodien und Etüden' },
  fr: { title: 'Bibliothèque de mélodies', melodies: 'Mélodies', scores: 'Mélodies et études' },
  es: { title: 'Biblioteca de melodías', melodies: 'Melodías', scores: 'Melodías y estudios' },
};

type Playback = {
  settings: Settings;
  play: (pitch: number) => void;
  playReference?: (pitch: number) => Promise<void>;
  stopReference: () => Promise<void> | undefined;
  onRestartOnMistakeChange: (enabled: boolean) => void;
};

export type MelodySelection = SequenceWork | (ImportedMelody & { key: number }) | SongSelection;

export function libraryWorkTitle(work: MelodySelection, language: Language) {
  if ('kind' in work) return work.song.title;
  return 'title' in work ? work.title : pathSequenceText[language].pieces[work.id][0];
}

export function MelodyLibraryScreen({ selection, open, capoAudio, ...playback }: Playback & {
  selection?: MelodySelection;
  open: (selection: MelodySelection) => void;
  capoAudio?: HarmonyAudio;
}) {
  const language = playback.settings.language;
  const t = melodyLibraryText[language];
  const [songsTab, setSongsTab] = useState(false);
  const sequenceText = pathSequenceText[language];
  const styles = useStyles();
  const tImport = musicXmlText[language];
  const [imported, setImported] = useState<Awaited<ReturnType<typeof listImportedMelodies>>>([]);
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<MusicXmlIssue | 'saved' | 'failed'>();
  const picking = useRef(false);

  useEffect(() => {
    let active = true;
    listImportedMelodies().then(works => { if (active) setImported(works); })
      .catch(() => { if (active) setFeedback('failed'); });
    return () => { active = false; };
  }, []);

  async function pickScore() {
    if (picking.current) return;
    picking.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
      if (picked.canceled) return;
      const file = picked.result;
      // Android document providers can return an opaque URI without the original name.
      const name = file.name.split(/\/|%2f/i).at(-1);
      const filename = name?.includes('.') ? decodeURI(name) : undefined;
      if (filename && !/\.musicxml$/i.test(filename)) throw new MusicXmlImportError('extension');
      if ((file.size ?? 0) > maxMusicXmlBytes) throw new MusicXmlImportError('size');
      setImported(await saveImportedMelody(parseMusicXml(await file.text(), filename)));
      setFeedback('saved');
    } catch (error) {
      const cancelled = error instanceof Error && 'code' in error && /_CANCEL(L)?ED$/.test(String(error.code));
      if (!cancelled) setFeedback(error instanceof MusicXmlImportError ? error.issue : 'failed');
    } finally {
      picking.current = false;
      setBusy(false);
    }
  }

  const tabs = <View style={styles.tabs}>
    <SongButton label={t.scores} selected={!songsTab} onPress={() => setSongsTab(false)} />
    <SongButton label={songLibraryTitle(language)} selected={songsTab} onPress={() => setSongsTab(true)} />
  </View>;
  if (songsTab || (selection && 'kind' in selection)) return <>
    {!selection && tabs}
    <SongLibrary settings={playback.settings} capoAudio={capoAudio}
      selection={selection && 'kind' in selection ? selection : undefined} open={open} />
  </>;
  if (selection) return <MelodyPractice key={'key' in selection ? `imported-${selection.key}` : selection.id} phrases={selection.phrases} {...playback} />;
  const groups = [
    { title: t.melodies, works: melodyLibrary.melodies },
    { title: sequenceText.steps.etudes[0], works: melodyLibrary.etudes },
  ];
  return <>
    {tabs}
    <View style={styles.group}>
      <PathButton onPress={() => { void pickScore(); }} disabled={busy}>{tImport.action}</PathButton>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showHelp }}
        onPress={() => setShowHelp(value => !value)} style={styles.helpButton}>
        <Text style={styles.helpLabel}>{tImport.help}</Text>
        <SettingsChevron expanded={showHelp} />
      </Pressable>
      {showHelp && <View style={styles.group}>
        <Text style={styles.instructions}>{tImport.steps}</Text>
        <Text style={styles.instructions}>{tImport.format}</Text>
        <Text style={styles.instructions}>{tImport.limits}</Text>
      </View>}
      {feedback && <Text accessibilityLiveRegion="polite" style={styles.instructions}>
        {feedback === 'saved' || feedback === 'failed' ? tImport[feedback] : tImport.errors[feedback]}
      </Text>}
    </View>
    {imported.length > 0 && <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>{tImport.imported}</Text>
      {imported.map(work => <LibraryRow key={work.key} title={work.title}
        detail={sequenceText.phraseCount(work.phrases.length)} onPress={() => open(work)} />)}
    </View>}
    {groups.map(group => <View key={group.title} style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>{group.title}</Text>
      {group.works.map(work => <LibraryRow key={work.id} title={sequenceText.pieces[work.id][0]}
        detail={`${sequenceText.difficulty[work.level - 1]} · ${sequenceText.phraseCount(work.phrases.length)}`}
        onPress={() => open(work)} />)}
    </View>)}
  </>;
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
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  group: { gap: space.sm },
  heading: { ...type.heading, color: p.ink },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 52,
    backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: radius.md },
  rowText: { flex: 1, gap: space.xs },
  title: { ...type.body, color: p.ink, fontWeight: '700' },
  detail: { ...type.caption, color: p.secondary },
  arrow: { fontSize: 24, color: p.accent },
  helpButton: { minHeight: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  helpLabel: { ...type.body, color: p.accent },
  instructions: { ...type.body, color: p.secondary },
  pressed: { opacity: 0.72 },
}));
