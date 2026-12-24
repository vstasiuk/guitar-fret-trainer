import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { bundledSongs } from './bundledSongs';
import type { BundledSong } from './bundledSongs';
import { ChordDiagram } from './ChordDiagram';
import { maxChordProBytes, parseChordPro, songChordNotes, transposeSongChord } from './chordPro';
import type { ChordProSong } from './chordPro';
import { getCatalog } from './chords';
import { radius, space, type } from './design';
import { listImportedSongs, listRepertoire, saveImportedSong, setSongInRepertoire } from './importedSongStorage';
import type { SavedSong } from './importedSongStorage';
import { PathButton } from './LearningPathButton';
import { rhythmPresets } from './metronome';
import type { StrummingExerciseId } from './metronome';
import { MetronomeScreen } from './MetronomeScreen';
import { metronomeExerciseText } from './metronomeTranslations';
import type { Language } from './music';
import { themedStyles } from './theme';

const strumIds = rhythmPresets.flatMap(item => 'strumming' in item ? [item.id] : []).join(', ');

const songText = {
  uk: {
    songs: 'Пісні', catalog: 'Каталог', mySongs: 'Мої пісні', import: 'Імпортувати ChordPro',
    addSong: 'Додати до моїх пісень', removeSong: 'Прибрати з моїх пісень',
    empty: 'Додай пісню з каталогу або імпортуй файл ChordPro.',
    fileHint: 'Файли .cho, .chordpro або .pro у кодуванні UTF-8.',
    preview: 'Попередній перегляд', save: 'Зберегти пісню', invalid: 'Не вдалося прочитати файл ChordPro.',
    error: 'Не вдалося відкрити або зберегти пісні.', all: 'Уся пісня', transpose: 'Транспонування',
    down: 'На півтон нижче', up: 'На півтон вище', reset: 'Початкова тональність', fret: 'лад',
    close: 'Закрити', unavailable: 'Для цього акорду немає аплікатури.',
    practice: 'Тренувати', back: 'До пісні', strumHint: 'Щоб додати посилання на бій, використай {strum: ID}.',
    sections: { intro: 'Вступ', verse: 'Куплет', chorus: 'Приспів', bridge: 'Бридж', outro: 'Закінчення', section: 'Частина' },
  },
  en: {
    songs: 'Songs', catalog: 'Catalog', mySongs: 'My songs', import: 'Import ChordPro',
    addSong: 'Add to my songs', removeSong: 'Remove from my songs',
    empty: 'Add a song from the catalog or import a ChordPro file.',
    fileHint: 'Use a UTF-8 .cho, .chordpro, or .pro file.',
    preview: 'Preview', save: 'Save song', invalid: 'Could not read the ChordPro file.',
    error: 'Could not load or save songs.', all: 'Whole song', transpose: 'Transpose',
    down: 'Down a semitone', up: 'Up a semitone', reset: 'Original key', fret: 'fret',
    close: 'Close', unavailable: 'No fingering is available for this chord.',
    practice: 'Practice', back: 'Back to song', strumHint: 'To link to an exercise, use {strum: ID}.',
    sections: { intro: 'Intro', verse: 'Verse', chorus: 'Chorus', bridge: 'Bridge', outro: 'Outro', section: 'Section' },
  },
  de: {
    songs: 'Songs', catalog: 'Katalog', mySongs: 'Meine Songs', import: 'ChordPro importieren',
    addSong: 'Zu meinen Songs hinzufügen', removeSong: 'Aus meinen Songs entfernen',
    empty: 'Füge einen Song aus dem Katalog hinzu oder importiere eine ChordPro-Datei.',
    fileHint: 'Verwende eine UTF-8-Datei mit .cho, .chordpro oder .pro.',
    preview: 'Vorschau', save: 'Song speichern', invalid: 'Die ChordPro-Datei konnte nicht gelesen werden.',
    error: 'Songs konnten nicht geladen oder gespeichert werden.', all: 'Ganzer Song', transpose: 'Transponieren',
    down: 'Einen Halbton tiefer', up: 'Einen Halbton höher', reset: 'Originaltonart', fret: 'Bund',
    close: 'Schließen', unavailable: 'Für diesen Akkord ist kein Griff verfügbar.',
    practice: 'Üben', back: 'Zum Song', strumHint: 'Verknüpfe eine Übung mit {strum: ID}.',
    sections: { intro: 'Intro', verse: 'Strophe', chorus: 'Refrain', bridge: 'Bridge', outro: 'Outro', section: 'Abschnitt' },
  },
  fr: {
    songs: 'Chansons', catalog: 'Catalogue', mySongs: 'Mes chansons', import: 'Importer un fichier ChordPro',
    addSong: 'Ajouter à mes chansons', removeSong: 'Retirer de mes chansons',
    empty: 'Ajoute une chanson du catalogue ou importe un fichier ChordPro.',
    fileHint: 'Utilisez un fichier UTF-8 .cho, .chordpro ou .pro.',
    preview: 'Aperçu', save: 'Enregistrer la chanson', invalid: 'Impossible de lire le fichier ChordPro.',
    error: 'Impossible de charger ou d’enregistrer les chansons.', all: 'Chanson entière', transpose: 'Transposition',
    down: 'Baisser d’un demi-ton', up: 'Monter d’un demi-ton', reset: 'Tonalité d’origine', fret: 'case',
    close: 'Fermer', unavailable: 'Aucun doigté disponible pour cet accord.',
    practice: 'S’entraîner', back: 'Retour à la chanson', strumHint: 'Utilise {strum: ID} pour créer un lien.',
    sections: { intro: 'Intro', verse: 'Couplet', chorus: 'Refrain', bridge: 'Pont', outro: 'Fin', section: 'Partie' },
  },
  es: {
    songs: 'Canciones', catalog: 'Catálogo', mySongs: 'Mis canciones', import: 'Importar ChordPro',
    addSong: 'Añadir a mis canciones', removeSong: 'Quitar de mis canciones',
    empty: 'Añade una canción del catálogo o importa un archivo ChordPro.',
    fileHint: 'Usa un archivo UTF-8 .cho, .chordpro o .pro.',
    preview: 'Vista previa', save: 'Guardar canción', invalid: 'No se pudo leer el archivo ChordPro.',
    error: 'No se pudieron cargar o guardar las canciones.', all: 'Canción completa', transpose: 'Transposición',
    down: 'Bajar un semitono', up: 'Subir un semitono', reset: 'Tonalidad original', fret: 'traste',
    close: 'Cerrar', unavailable: 'No hay digitación disponible para este acorde.',
    practice: 'Practicar', back: 'Volver a la canción', strumHint: 'Usa {strum: ID} para enlazar un ejercicio.',
    sections: { intro: 'Intro', verse: 'Estrofa', chorus: 'Estribillo', bridge: 'Puente', outro: 'Final', section: 'Sección' },
  },
};

export const songLibraryTitle = (language: Language) => songText[language].songs;

export type SongSelection = { kind: 'song'; song: SavedSong | BundledSong }
  | { kind: 'song-preview'; song: ChordProSong; filename: string; source: string };

export function SongLibrary({ language, selection, open }: {
  language: Language;
  selection?: SongSelection;
  open: (selection: SongSelection) => void;
}) {
  const t = songText[language];
  const styles = useStyles();
  const [songs, setSongs] = useState<SavedSong[]>([]);
  const [personal, setPersonal] = useState(false);
  const [repertoire, setRepertoire] = useState<string[]>();
  const [savingRepertoire, setSavingRepertoire] = useState(false);
  const [feedback, setFeedback] = useState<'invalid' | 'error'>();
  const [busy, setBusy] = useState(false);
  const action = useRef(false);
  const activeSelection = useRef<SongSelection | undefined>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    listRepertoire()
      .then(ids => { if (mounted.current) setRepertoire(ids); })
      .catch(() => { if (mounted.current) setFeedback('error'); });
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    activeSelection.current = selection;
    if (selection) return;
    let active = true;
    listImportedSongs()
      .then(items => { if (active) setSongs(items); })
      .catch(() => { if (active) setFeedback('error'); });
    return () => { active = false; };
  }, [selection]);

  async function pickSong() {
    if (action.current) return;
    action.current = true;
    setFeedback(undefined);
    setBusy(true);
    try {
      const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
      if (picked.canceled) return;
      const file = picked.result;
      const filename = decodeURI(file.name.split(/\/|%2f/i).at(-1) || '');
      const hasExtension = /\.[^./]+$/u.test(filename);
      if ((hasExtension && !/\.(?:cho|crd|chopro|chordpro|pro)$/i.test(filename))
        || (file.size ?? 0) > maxChordProBytes) throw new Error('Invalid ChordPro file');
      const source = await file.text();
      const importName = hasExtension ? filename : 'ChordPro.cho';
      const song = parseChordPro(source, importName);
      if (mounted.current) open({ kind: 'song-preview', song, filename: importName, source });
    } catch (error) {
      const cancelled = error instanceof Error && 'code' in error && /_CANCEL(L)?ED$/.test(String(error.code));
      if (!cancelled) setFeedback('invalid');
    } finally {
      action.current = false;
      setBusy(false);
    }
  }

  async function saveSong(draft: Extract<SongSelection, { kind: 'song-preview' }>) {
    if (action.current) return;
    action.current = true;
    setFeedback(undefined);
    setBusy(true);
    try {
      const saved = await saveImportedSong(draft.filename, draft.source);
      if (activeSelection.current === draft && mounted.current) {
        setPersonal(true);
        open({ kind: 'song', song: saved });
      }
      setSongs(items => items.some(item => item.id === saved.id) ? items : [...items, saved]);
    } catch {
      setFeedback('error');
    } finally {
      action.current = false;
      setBusy(false);
    }
  }

  async function toggleRepertoire(id: string, included: boolean) {
    setFeedback(undefined);
    setSavingRepertoire(true);
    try {
      setRepertoire(await setSongInRepertoire(id, included));
    } catch {
      setFeedback('error');
    } finally {
      setSavingRepertoire(false);
    }
  }

  function songRow(song: SavedSong | BundledSong) {
    const id = song.id;
    const inRepertoire = typeof id === 'string' && repertoire?.includes(id);
    return <View key={id} style={styles.songRow}>
      <Pressable accessibilityRole="button" style={styles.songLink}
        onPress={() => open({ kind: 'song', song })}>
        <Text style={styles.heading}>{song.title}</Text>
        {!!song.artist && <Text style={styles.detail}>{song.artist}</Text>}
      </Pressable>
      {typeof id === 'string' && <SongButton label={inRepertoire ? personal ? '×' : '✓' : '+'}
        description={`${inRepertoire ? t.removeSong : t.addSong}, ${song.title}`}
        selected={inRepertoire && !personal} disabled={!repertoire || savingRepertoire}
        onPress={() => { void toggleRepertoire(id, !inRepertoire); }} />}
    </View>;
  }

  const message = feedback && <Text style={styles.detail} accessibilityLiveRegion="polite">{t[feedback]}</Text>;
  if (selection) return <View style={styles.stack}>
    {selection.kind === 'song-preview' && <View style={styles.stack}>
      <Text style={styles.detail}>{t.preview}</Text>
      {message}
      <PathButton onPress={() => { void saveSong(selection); }} disabled={busy}>{t.save}</PathButton>
    </View>}
    <SongReader key={selection.kind === 'song' ? selection.song.id : 'preview'} song={selection.song} language={language} />
  </View>;

  const savedCatalogSongs = (repertoire ?? []).flatMap(id => {
    const song = bundledSongs.find(item => item.id === id);
    return song ? [song] : [];
  });
  return <View style={styles.stack}>
    <View style={styles.controls}>
      <SongButton label={t.catalog} selected={!personal} onPress={() => setPersonal(false)} />
      <SongButton label={t.mySongs} selected={personal} onPress={() => setPersonal(true)} />
    </View>
    {message}
    {personal ? <>
      {savedCatalogSongs.map(songRow)}
      {songs.map(songRow)}
      {repertoire && savedCatalogSongs.length === 0 && songs.length === 0 && <Text style={styles.detail}>{t.empty}</Text>}
      <PathButton onPress={() => { void pickSong(); }} disabled={busy}>{t.import}</PathButton>
      <Text style={styles.detail}>{t.fileHint}</Text>
      <Text style={styles.detail}>{t.strumHint}{"\n"}{strumIds}</Text>
    </> : bundledSongs.map(songRow)}
  </View>;
}

function SongReader({ song, language }: { song: ChordProSong; language: Language }) {
  const t = songText[language];
  const styles = useStyles();
  const [shift, setShift] = useState(0);
  const [part, setPart] = useState<number>();
  const [selectedChord, setSelectedChord] = useState<string>();
  const [strumPractice, setStrumPractice] = useState<StrummingExerciseId>();
  const key = song.key && songChordNotes(song.key);
  const preferFlats = !!key && (key.accidental === 'b' || (key.root === 5 && key.suffix === ''));
  const transpose = (label: string) => transposeSongChord(label, shift, preferFlats);
  const chord = selectedChord && songChordNotes(selectedChord);
  const shape = chord && chord.bass === undefined
    ? getCatalog().find(item => item.root === chord.root && item.suffix === chord.suffix)?.shapes[0]
    : undefined;
  const names = song.sections.map(section => section.label || t.sections[section.kind]);
  const labels = names.map((name, index) => names.indexOf(name) === names.lastIndexOf(name) ? name
    : `${name} ${names.slice(0, index + 1).filter(item => item === name).length}`);

  function practiceLink(id: StrummingExerciseId) {
    const exercise = rhythmPresets.findIndex(item => item.id === id);
    const [label] = metronomeExerciseText(language, exercise);
    return <PathButton onPress={() => setStrumPractice(id)}>{t.practice} · {label}</PathButton>;
  }

  return <View style={styles.stack}>
    {!!song.artist && <Text style={styles.detail}>{song.artist}</Text>}
    <View style={styles.controls}>
      <Text style={styles.detail}>{t.transpose}</Text>
      <SongButton label="−" description={t.down} onPress={() => setShift(value => Math.max(-11, value - 1))} disabled={shift === -11} />
      <SongButton label={`${song.key ? transpose(song.key) + '  ' : ''}${shift > 0 ? '+' : ''}${shift}`}
        description={`${t.reset}, ${shift}`} onPress={() => setShift(0)} />
      <SongButton label="+" description={t.up} onPress={() => setShift(value => Math.min(11, value + 1))} disabled={shift === 11} />
    </View>
    {song.sections.length > 1 && <View style={styles.controls}>
      <SongButton label={t.all} selected={part === undefined} onPress={() => setPart(undefined)} />
      {labels.map((label, index) => <SongButton key={index} label={label} selected={part === index} onPress={() => setPart(index)} />)}
    </View>}
    {song.strum && practiceLink(song.strum)}
    {song.sections.map((section, index) => (part === undefined || part === index) && <View key={index} style={styles.section}>
      {(section.label || section.kind !== 'section' || song.sections.length > 1) &&
        <Text accessibilityRole="header" style={styles.heading}>{labels[index]}</Text>}
      {section.strum && section.strum !== song.strum && practiceLink(section.strum)}
      {section.lines.map((line, lineIndex) => {
        const hasChords = line.some(word => word.some(token => token.chord));
        return <View key={lineIndex} style={line.length ? styles.line : styles.blankLine}>
          {line.map((word, wordIndex) => <View key={wordIndex} style={styles.word}>
            {word.map(({ chord: symbol, text }, tokenIndex) => {
              const label = symbol && transpose(symbol);
              return <View key={tokenIndex} style={styles.token}>
                {label ? <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
                  onPress={() => setSelectedChord(label)} style={styles.chordTouch}>
                  <Text style={styles.chord}>{label}</Text>
                </Pressable> : hasChords && <Text accessible={false} style={styles.chordPlaceholder}> </Text>}
                {!!text && <Text style={styles.lyric}>{text}</Text>}
              </View>;
            })}
          </View>)}
        </View>;
      })}
    </View>)}
    {strumPractice && <Modal animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setStrumPractice(undefined)}>
      <SafeAreaView style={styles.practiceModal} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.practiceContent}>
          <PathButton onPress={() => setStrumPractice(undefined)}>{t.back}</PathButton>
          <MetronomeScreen language={language} focusedExercise={strumPractice} />
        </ScrollView>
      </SafeAreaView>
    </Modal>}
    <Modal visible={!!selectedChord} transparent animationType="fade" onRequestClose={() => setSelectedChord(undefined)}>
      <View style={styles.backdrop}>
        <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalContent}>
          <View accessibilityViewIsModal style={styles.card}>
            <Text accessibilityRole="header" style={styles.heading}>{selectedChord}</Text>
            {shape ? <ChordDiagram shape={shape} fretLabel={t.fret} /> : <Text style={styles.detail}>{t.unavailable}</Text>}
            <PathButton onPress={() => setSelectedChord(undefined)}>{t.close}</PathButton>
          </View>
        </ScrollView>
      </View>
    </Modal>
  </View>;
}

export function SongButton({ label, description, selected, disabled, onPress }: {
  label: string; description?: string; selected?: boolean; disabled?: boolean; onPress: () => void;
}) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityLabel={description} accessibilityState={{ selected, disabled }}
    disabled={disabled} onPress={onPress} style={[styles.button, selected && styles.selected, disabled && styles.disabled]}>
    <Text style={[styles.buttonText, selected && styles.selectedText]}>{label}</Text>
  </Pressable>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  stack: { gap: space.sm },
  section: { gap: space.xs, paddingVertical: space.sm },
  heading: { ...type.heading, color: p.ink },
  detail: { ...type.caption, color: p.secondary },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs },
  button: { minHeight: 44, minWidth: 44, paddingHorizontal: space.sm, justifyContent: 'center',
    alignItems: 'center', borderRadius: radius.md, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border },
  selected: { backgroundColor: p.accent, borderColor: p.accent },
  buttonText: { ...type.caption, color: p.ink, fontWeight: '700' },
  selectedText: { color: p.onAccent },
  disabled: { opacity: 0.5 },
  card: { gap: space.sm, padding: space.md, borderRadius: radius.md,
    backgroundColor: p.surface, borderWidth: 1, borderColor: p.border },
  songRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingRight: space.sm,
    borderRadius: radius.md, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border },
  songLink: { flex: 1, padding: space.md, gap: space.xs },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: space.xs, rowGap: space.xs },
  blankLine: { height: space.xs },
  word: { flexDirection: 'row', maxWidth: '100%', flexShrink: 1 },
  token: { flexShrink: 1 },
  chordTouch: { alignSelf: 'flex-start' },
  chord: { ...type.caption, color: p.accent, fontWeight: '700' },
  chordPlaceholder: { ...type.caption, fontWeight: '700' },
  lyric: { ...type.body, color: p.ink },
  backdrop: { flex: 1, justifyContent: 'center', backgroundColor: '#0009', padding: space.md },
  modalScroll: { flexGrow: 0 },
  modalContent: { alignItems: 'center' },
  practiceModal: { flex: 1, backgroundColor: p.surface },
  practiceContent: { gap: space.md, padding: space.md },
}));
