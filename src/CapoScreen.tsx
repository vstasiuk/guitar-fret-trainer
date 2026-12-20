import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { capoChordName, capoFrets, capoOptions, capoRoots, openCapoChords } from './capo';
import type { OpenCapoChord } from './capo';
import { capoText } from './capoTranslations';
import { ChordDiagram } from './ChordDiagram';
import { getCatalog, pitches } from './chords';
import { chordTranslations } from './chordTranslations';
import type { HarmonyAudio } from './HarmonyScreen';
import { HarmonyChoices, useHarmonyStyles } from './HarmonyUI';
import { PathButton } from './LearningPathButton';
import type { Settings } from './music';
import { SettingsSegments } from './settingsUI';

export function CapoScreen({ settings, audio }: { settings: Settings; audio?: HarmonyAudio }) {
  const styles = useHarmonyStyles();
  const t = capoText[settings.language];
  const c = chordTranslations[settings.language];
  const [direction, setDirection] = useState<'forward' | 'reverse'>('forward');
  const [shape, setShape] = useState<OpenCapoChord>(openCapoChords[2]);
  const [fret, setFret] = useState(3);
  const [target, setTarget] = useState<typeof capoRoots[number]>('B♭');
  const [suffix, setSuffix] = useState<'' | 'm'>('');
  const [optionId, setOptionId] = useState<string>();
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    const stop = () => { void audio?.stop().catch(() => {}); };
    const listener = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    return () => { listener.remove(); stop(); };
  }, [audio]);

  function update(action: () => void) {
    void audio?.stop().catch(() => {});
    setAudioError(false);
    action();
  }

  const options = capoOptions(capoRoots.indexOf(target), suffix);
  const recommendation = options.find(item => item.chord.id === optionId) ?? options[0];
  const chosen = direction === 'forward' ? { chord: shape, fret } : recommendation;
  const diagram = getCatalog().find(chord => chord.id === chosen.chord.id)!.shapes[0];
  const capoLabel = (position: number) => position === 0 ? t.noCapo : t.fret + ' ' + position;

  return <>
    <Text style={styles.body}>{t.intro}</Text>
    <SettingsSegments value={direction} onChange={value => update(() => setDirection(value))}
      options={[{ value: 'forward', label: t.forward }, { value: 'reverse', label: t.reverse }]} />
    {direction === 'forward' ? <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{t.shape}</Text>
        <HarmonyChoices options={openCapoChords.map(chord => ({ value: chord.id, label: chord.id }))}
          selected={[shape.id]} onSelect={id => update(() => setShape(openCapoChords.find(chord => chord.id === id)!))} />
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{t.fret}</Text>
        <HarmonyChoices options={capoFrets.map(value => ({ value: String(value), label: String(value) }))}
          selected={[String(fret)]} onSelect={value => update(() => setFret(Number(value)))} />
      </View>
    </> : <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{t.target}</Text>
        <SettingsSegments value={suffix} onChange={value => update(() => { setSuffix(value); setOptionId(undefined); })}
          options={[{ value: '', label: c.major }, { value: 'm', label: c.minor }]} />
        <HarmonyChoices options={capoRoots.map(value => ({ value, label: value + suffix }))} selected={[target]}
          onSelect={value => update(() => { setTarget(value); setOptionId(undefined); })} />
      </View>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{t.options}</Text>
        <HarmonyChoices options={options.map(({ chord, fret: position }) => ({ value: chord.id, label: chord.id + ' · ' + capoLabel(position) }))}
          selected={[recommendation.chord.id]} onSelect={value => update(() => setOptionId(value))} />
      </View>
    </>}
    <View style={styles.card}>
      <Text accessibilityLiveRegion="polite" style={styles.heading}>{t.sounding} {capoChordName(chosen.chord, chosen.fret)}</Text>
      <Text style={styles.body}>{t.shape} {chosen.chord.id} · {capoLabel(chosen.fret)}</Text>
      <ChordDiagram shape={diagram} fretLabel={c.fret} />
      {chosen.fret > 0 && <Text style={styles.secondary}>{t.relativeFrets}</Text>}
      {audio?.playChord && <PathButton secondary onPress={() => {
        setAudioError(false);
        void audio.playChord!(pitches(diagram).map(pitch => pitch + chosen.fret), false).catch(() => setAudioError(true));
      }}>{t.listen}</PathButton>}
      {audioError && <Text accessibilityLiveRegion="polite" style={styles.secondary}>{c.unavailable}</Text>}
    </View>
  </>;
}
