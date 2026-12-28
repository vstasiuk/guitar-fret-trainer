import { PentatonicGuide } from './PentatonicGuide';
import { FifthsGuide } from './FifthsGuide';
import type { FifthsSelection, NamedChord } from './fifths';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { capoText } from './capoTranslations';
import { ChordDiagram } from './ChordDiagram';
import { chordNotes, getCatalog, pitches } from './chords';
import type { Shape } from './chords';
import { chordTranslations } from './chordTranslations';
import { radius, space, type } from './design';
import { expandedLabels, expandedLesson, expandedTopics, firstProgression, openStrings, staffFretPositions, tabPhrase, triadChords } from './expandedTheory';
import type { ExpandedTopic } from './expandedTheory';
import { Fretboard } from './Fretboard';
import { GuitarPartsGuide } from './GuitarPartsGuide';
import { PathButton } from './LearningPathButton';
import { learningPathText } from './learningPathTranslations';
import { metronomeTranslations } from './metronomeTranslations';
import { positionAt, showNoteNames, soundingNoteLabel, strings } from './music';
import type { Language, Position, Settings } from './music';
import { RhythmDurationGuide, ZoomableRhythmStaff } from './RhythmDurationGuide';
import { SeventhChordGuide } from './SeventhChordGuide';
import { StaffMeasures, StaffNote } from './StaffNote';
import { staffPlacement } from './staff';
import { themedStyles } from './theme';
import { translations } from './translations';
import { tunerTranslations } from './tunerTranslations';
import { theoryLessons } from './theory';

type Audio = {
  play: (pitch: number) => Promise<void>;
  playChord?: (notes: number[], arpeggio: boolean) => Promise<void>;
  stop: () => Promise<void>;
};
type PlaybackRun = { timer?: ReturnType<typeof setTimeout> };
type Beat = { beats: number; sound: number | number[] | null };
const quarterMs = 700;
const rhythmNote = positionAt(1, 0);
const rhythmScore = [
  { beats: 1, position: rhythmNote }, { beats: 0.5, position: rhythmNote, joinNext: 'beam' as const },
  { beats: 0.5, position: rhythmNote },
  { beats: 1, position: null }, { beats: 1, position: rhythmNote },
];
const rhythm = rhythmScore.map(({ beats, position }) => ({ beats, sound: position?.pitch ?? null }));
const phrase = tabPhrase.map(({ position, beats }) => ({ sound: position.pitch, beats }));
const compactF: Shape = { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1],
  barre: { fret: 1, from: 4, to: 5 }, score: 0 };
const meterBeats = (beats: number): Beat[] => Array.from({ length: beats * 2 },
  (_, i) => ({ beats: 1, sound: i % beats === 0 ? 67 : 60 }));

function getExampleChord(id: string) {
  const chord = getCatalog().find(item => item.id === id)!;
  return { chord, shape: id === 'F' ? compactF : chord.shapes[0] };
}

function useExampleAudio(audio?: Audio) {
  const run = useRef<PlaybackRun | undefined>(undefined);
  const [active, setActive] = useState<number>();
  const [failed, setFailed] = useState(false);
  const cancel = useCallback(() => {
    if (run.current?.timer !== undefined) clearTimeout(run.current.timer);
    run.current = undefined;
    void audio?.stop().catch(() => undefined);
  }, [audio]);

  function stop() {
    cancel();
    setActive(undefined);
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        cancel();
        setActive(undefined);
      }
    });
    return () => {
      subscription.remove();
      cancel();
    };
  }, [cancel]);

  async function sound(value: Beat['sound']) {
    if (!audio) return;
    if (value === null) await audio.stop();
    else if (Array.isArray(value)) await audio.playChord?.(value, false);
    else await audio.play(value);
  }

  function playSingle(value: Beat['sound']) {
    if (run.current) stop();
    setFailed(false);
    void sound(value).catch(() => setFailed(true));
  }

  function play(beats: readonly Beat[]) {
    if (run.current) { stop(); return; }
    setFailed(false);
    const request: PlaybackRun = {};
    run.current = request;
    let scheduled = performance.now();
    function step(index: number) {
      if (run.current !== request) return;
      const beat = beats[index];
      if (!beat) { stop(); return; }
      setActive(index);
      void sound(beat.sound).catch(() => {
        if (run.current === request) {
          stop();
          setFailed(true);
        }
      });
      scheduled += beat.beats * quarterMs;
      request.timer = setTimeout(() => step(index + 1), Math.max(0, scheduled - performance.now()));
    }
    step(0);
  }

  return { active, failed, play, playSingle, stop };
}

export function ExpandedTheoryGuide({ topic, settings, audio, fifthsSelection, onFifthsSelect, openFifthsPractice, openPentatonicPractice, onTune, onMetronome, onOctaves, onCapo }: {
  fifthsSelection: FifthsSelection;
  onFifthsSelect: (selection: FifthsSelection) => void;
  openFifthsPractice: (chords: readonly NamedChord[]) => void;
  openPentatonicPractice: () => void;
  topic: ExpandedTopic; settings: Settings; audio?: Audio; onTune: () => void; onMetronome: () => void; onOctaves: () => void;
  onCapo: () => void;
}) {
  const { language } = settings;
  const styles = useStyles();
  const labels = expandedLabels[language];
  const metro = metronomeTranslations[language];
  const player = useExampleAudio(audio);
  const [selected, setSelected] = useState<Position>(openStrings[0]);
  const [meter, setMeter] = useState(3);
  const [chordIndex, setChordIndex] = useState(0);
  const [taps, setTaps] = useState<number[]>([]);
  const [tapping, setTapping] = useState(false);
  const isChordLesson = topic === 'triads' || topic === 'progression' || topic === 'fifths';
  const audioAvailable = Boolean(audio && (!isChordLesson || audio.playChord));

  function pick(position: Position) {
    setSelected(position);
    player.playSingle(position.pitch);
  }

  function demo(beats: readonly Beat[]) {
    return <PathButton secondary onPress={() => player.play(beats)}>
      {player.active === undefined ? labels.listen : metro.stop}
    </PathButton>;
  }

  let example;
  switch (topic) {
    case 'capo':
      example = <PathButton secondary onPress={onCapo}>{capoText[language].calculator}</PathButton>;
      break;
    case 'guitarParts':
      example = <GuitarPartsGuide language={language} />;
      break;
    case 'standardTuning':
    case 'stringsOnStaff': {
      const spelling = settings.notation === 'flat' ? 'flat' : 'sharp';
      const placement = staffPlacement(selected.pitch, spelling);
      const name = showNoteNames(placement.label, language);
      const sounding = showNoteNames(soundingNoteLabel(selected.pitch, spelling), language);
      example = <>
        {topic === 'standardTuning' ? <View style={styles.choices}>
          {openStrings.map(position => <Choice key={position.string} selected={selected.string === position.string}
            onPress={() => pick(position)}>{`${position.string} · ${showNoteNames(soundingNoteLabel(position.pitch, spelling), language)}`}</Choice>)}
        </View> : <Fretboard settings={{ ...settings, mode: 'advanced', first: 0, last: 3, strings: openStrings.map(p => p.string) }}
          example={staffFretPositions} tapped={selected} onSelect={pick} />}
        <View style={styles.staffPreview}>
          <StaffNote placement={placement} label={name} />
          <Text style={styles.body} accessibilityLiveRegion="polite">
            {topic === 'stringsOnStaff' ? `${name} → ${sounding}` : sounding}
          </Text>
        </View>
        <PathButton secondary onPress={topic === 'standardTuning' ? onTune : onOctaves}>
          {topic === 'standardTuning' ? tunerTranslations[language].title : theoryLessons[language].octaveMarks.title}
        </PathButton>
      </>;
      break;
    }
    case 'durations':
      example = <>
        <RhythmDurationGuide language={language} />
        <ZoomableRhythmStaff notes={rhythmScore.map((event, index) => ({
          ...event, caption: labels.count[index], marked: taps.includes(index),
        }))} meter="4/4" language={language} activeIndex={player.active} />
        {audioAvailable && <PathButton secondary onPress={() => {
          setTapping(false);
          setTaps([]);
          player.play(rhythm);
        }}>{player.active === undefined ? labels.listen : metro.stop}</PathButton>}
        <PathButton disabled={!audioAvailable} onPress={() => {
          if (player.active !== undefined) {
            const index = player.active;
            if (tapping && rhythm[index].sound !== null) setTaps(values => values.includes(index) ? values : [...values, index]);
          } else if (audioAvailable) {
            setTaps([]);
            setTapping(true);
            player.play(rhythm);
          }
        }}>{labels.tap}</PathButton>
        {tapping && player.active === undefined && <Text accessibilityLiveRegion="polite" style={styles.body}>
          {taps.length === rhythm.length - 1 ? '✓ ' + labels.correct : labels.retry}
        </Text>}
        <PathButton secondary onPress={onMetronome}>{metro.title}</PathButton>
      </>;
      break;
    case 'meters':
      example = <>
        <View style={styles.choices}>{[3, 4].map(value => <Choice key={value} selected={value === meter}
          onPress={() => setMeter(value)} disabled={player.active !== undefined}>{`${value}/4`}</Choice>)}</View>
        <View style={styles.choices}>{Array.from({ length: meter * 2 }, (_, index) =>
          <View key={index} style={[styles.beat, player.active === index && styles.selected]}>
            <Text style={(index % meter === 0 ? styles.heading : styles.body)}>{index % meter + 1}</Text>
          </View>)}</View>
        {audioAvailable && demo(meterBeats(meter))}
        <PathButton secondary onPress={onMetronome}>{metro.title}</PathButton>
      </>;
      break;
    case 'tablature':
    case 'staffAndTab':
      example = <>
        {topic === 'staffAndTab' && <StaffMeasures notes={tabPhrase} meter="4/4" language={language} activeIndex={player.active} />}
        <TabExample language={language} active={player.active} onPick={position => player.playSingle(position.pitch)} />
        {audioAvailable && demo(phrase)}
      </>;
      break;
    case 'pentatonic':
      example = <PentatonicGuide settings={settings} play={audio ? player.playSingle : undefined} openPractice={openPentatonicPractice} />;
      break;
    case 'fifths':
      example = <FifthsGuide language={language} selection={fifthsSelection} onSelect={onFifthsSelect}
        openPractice={openFifthsPractice} step={player.active} stopPlayback={player.stop}
        playChords={audioAvailable ? chords => player.play(chords.map(({ id }) => ({
          sound: pitches(getExampleChord(id).shape), beats: 2,
        }))) : undefined} />;
      break;
    case 'sevenths':
      example = <SeventhChordGuide language={language} playing={player.active !== undefined} stopPlayback={player.stop}
        playChord={audio?.playChord ? player.playSingle : undefined}
        playSequence={audio ? (sounds, beats) => player.play(sounds.map(sound => ({ sound, beats }))) : undefined} />;
      break;
    case 'triads':
    case 'progression': {
      const ids = topic === 'triads' ? triadChords : firstProgression;
      const { chord, shape } = getExampleChord(ids[player.active ?? chordIndex]);
      const names = chordNotes(chord, topic === 'triads' && chord.id === 'Cm');
      example = <>
        <View style={styles.choices}>{ids.map((id, index) => <Choice key={index}
          selected={(player.active ?? chordIndex) === index} onPress={() => {
            setChordIndex(index);
            player.playSingle(pitches(getExampleChord(id).shape));
          }}>{topic === 'progression' ? `${['I', 'IV', 'V', 'I'][index]} · ${id}` : id}</Choice>)}</View>
        <Text style={styles.heading}>{names.map(name => showNoteNames(name, language)).join(' · ')}</Text>
        <ChordDiagram shape={shape} fretLabel={chordTranslations[language].fret} />
        {audioAvailable && demo(ids.map(id => ({ sound: pitches(getExampleChord(id).shape), beats: topic === 'triads' ? 2 : 4 })))}
      </>;
      break;
    }
  }
  return <>
    {example}
    {player.failed && <Text accessibilityLiveRegion="polite" style={styles.body}>{learningPathText[language].previewError}</Text>}
    {!audioAvailable && topic !== 'guitarParts' && topic !== 'capo' && <Text style={styles.body}>{metro.unavailable}</Text>}
    <LessonCheck topic={topic} language={language} />
  </>;
}

function Choice({ children, onPress, selected, disabled }: {
  children: string; onPress: () => void; selected?: boolean; disabled?: boolean;
}) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
    onPress={onPress} style={[styles.choice, selected && styles.selected]}>
    <Text style={styles.body}>{children}</Text>
  </Pressable>;
}

function LessonCheck({ topic, language }: { topic: ExpandedTopic; language: Language }) {
  const styles = useStyles();
  const labels = expandedLabels[language];
  const { question, choices } = expandedLesson(language, topic);
  const [selected, setSelected] = useState<string>();
  const offset = expandedTopics.indexOf(topic) % choices.length;
  const ordered = [...choices.slice(offset), ...choices.slice(0, offset)];
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.heading}>{question}</Text>
    {ordered.map(choice => <Choice key={choice} onPress={() => setSelected(choice)} selected={selected === choice}>{choice}</Choice>)}
    {selected && <Text accessibilityLiveRegion="polite" style={styles.body}>
      {selected === choices[0] ? '✓ ' + labels.correct : labels.retry}
    </Text>}
  </View>;
}

function TabExample({ language, active, onPick }: {
  language: Language; active?: number; onPick: (position: Position) => void;
}) {
  const styles = useStyles();
  const [picked, setPicked] = useState<number>();
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.heading}>TAB</Text>
    {[...strings].sort((a, b) => a.number - b.number).map(({ number }) => <View key={number} style={styles.tabRow}>
      <Text style={styles.body}>{number}</Text>
      <View style={styles.tabTrack}>
        <View style={styles.tabLine} />
        {tabPhrase.map(({ position }, i) => <View key={i} style={styles.tabColumn}>
          {position.string === number && <Pressable accessibilityRole="button"
            accessibilityLabel={translations[language].fretPosition(position.string, position.fret)}
            onPress={() => { setPicked(i); onPick(position); }}
            style={[styles.tabFret, (active ?? picked) === i && styles.selected]}>
            <Text style={styles.heading}>{position.fret}</Text>
          </Pressable>}
        </View>)}
      </View>
    </View>)}
  </View>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  body: { ...type.body, color: p.ink },
  heading: { ...type.button, color: p.ink },
  card: { backgroundColor: p.surface, borderRadius: radius.md, padding: space.md, gap: space.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  choice: { backgroundColor: p.surface, borderColor: p.border, borderWidth: 1, borderRadius: radius.sm, padding: space.sm,
    minWidth: 44, minHeight: 44, justifyContent: 'center' },
  beat: { minHeight: 44, minWidth: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface,
    borderRadius: radius.sm, padding: space.xs },
  selected: { backgroundColor: p.tint, borderColor: p.accent, borderWidth: 1 },
  staffPreview: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tabRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tabTrack: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  tabLine: { position: 'absolute', width: '100%', height: StyleSheet.hairlineWidth, backgroundColor: p.secondary },
  tabColumn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabFret: { backgroundColor: p.surface, minWidth: 44, minHeight: 44, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center' },
}));
