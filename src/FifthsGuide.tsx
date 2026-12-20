import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fifthsKeys, fifthsKeyChords, fifthsKeyRoot, fifthsNeighbor, fifthsProgressions, fifthsSectorAt } from './fifths';
import type { FifthsSelection, NamedChord } from './fifths';
import { fifthsText } from './fifthsTranslations';
import { HarmonyChoices, useHarmonyStyles } from './HarmonyUI';
import { PathButton } from './LearningPathButton';
import { metronomeTranslations } from './metronomeTranslations';
import type { Language } from './music';
import { useTheme } from './theme';

type CircleProps = {
  language: Language;
  selection: FifthsSelection;
  onSelect: (selection: FifthsSelection) => void;
};

const rings = ['major', 'minor'] as const;

function CircleOfFifths({ language, selection, onSelect }: CircleProps) {
  const t = fifthsText[language];
  const { palette } = useTheme();
  const [size, setSize] = useState(0);
  const { sector, mode } = selection;
  const selectedKey = fifthsKeyRoot(selection) + (mode === 'minor' ? 'm' : '');
  const left = fifthsNeighbor(sector, -1);
  const right = fifthsNeighbor(sector, 1);
  const oppositeRing = mode === 'major' ? 'minor' : 'major';
  const chordNumbers = mode === 'major' ? ['IV', 'I', 'V'] : ['iv', 'i', 'v'];

  function wedgeFill(index: number, ring: FifthsSelection['mode']) {
    if (index === sector && ring === mode) return palette.accent;
    if (index === sector || (ring === mode && (index === left || index === right))) return palette.warningSurface;
    return ring === 'major' ? palette.surface : palette.tint;
  }

  function ringLayer(ring: FifthsSelection['mode'], diameter: number) {
    const depth = diameter * 0.53;
    const side = depth * Math.tan(Math.PI / 12);
    return <View pointerEvents="none" style={[circleStyles.ring, {
      width: diameter, height: diameter, left: (size - diameter) / 2, top: (size - diameter) / 2,
      borderRadius: diameter / 2, backgroundColor: ring === 'major' ? palette.surface : palette.tint,
    }]}>
      {fifthsKeys.map((_, index) => {
        const fill = wedgeFill(index, ring);
        return <View key={index} style={[StyleSheet.absoluteFill, { transform: [{ rotate: index * 30 + 'deg' }] }]}>
          <View style={[circleStyles.wedge, { left: diameter / 2 - side, top: diameter / 2 - depth,
            borderTopWidth: depth, borderLeftWidth: side + 0.6, borderRightWidth: side + 0.6, borderTopColor: fill }]} />
        </View>;
      })}
      {fifthsKeys.map((_, index) => <View key={index} style={[StyleSheet.absoluteFill, { transform: [{ rotate: index * 30 + 15 + 'deg' }] }]}>
        <View style={[circleStyles.spoke, { left: diameter / 2, height: diameter / 2, backgroundColor: palette.secondary, opacity: 0.44 }]} />
      </View>)}
    </View>;
  }

  function outline(diameter: number) {
    return <View pointerEvents="none" style={[circleStyles.ring, {
      width: diameter, height: diameter, borderRadius: diameter / 2,
      top: (size - diameter) / 2, left: (size - diameter) / 2, borderColor: palette.secondary, borderWidth: 1,
    }]} />;
  }

  return <View style={circleStyles.fig}
    onLayout={({ nativeEvent }) => setSize(nativeEvent.layout.width)}>
    {size > 0 && <>
      {ringLayer('major', size)}
      {ringLayer('minor', size * 0.71)}
      <View pointerEvents="none" style={[circleStyles.center, {
        width: size * 0.38, height: size * 0.38, top: size * 0.31, left: size * 0.31,
        borderRadius: size * 0.19, backgroundColor: palette.surface,
      }]}>
        <Text style={[circleStyles.centerKey, { color: palette.ink }]} maxFontSizeMultiplier={1.3}>{selectedKey}</Text>
        <Text style={[circleStyles.centerMode, { color: palette.secondary }]} maxFontSizeMultiplier={1.2}>{t[mode]}</Text>
      </View>
      {outline(size)}
      {outline(size * 0.71)}
      {outline(size * 0.38)}
      <Pressable accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill}
        onPress={({ nativeEvent }) => {
          const next = fifthsSectorAt(nativeEvent.locationX, nativeEvent.locationY, size);
          if (next) onSelect(next);
        }} />
      {rings.flatMap(ring => fifthsKeys.map((key, index) => {
        const angle = index * Math.PI / 6;
        const distance = size * (ring === 'major' ? 0.425 : 0.272);
        const x = size / 2 + distance * Math.sin(angle);
        const y = size / 2 - distance * Math.cos(angle);
        const selected = index === sector && ring === mode;
        const label = key[ring] + (ring === 'minor' ? 'm' : '');
        const numeral = ring === mode ? index === left ? chordNumbers[0]
          : index === sector ? chordNumbers[1] : index === right ? chordNumbers[2] : undefined : undefined;
        const width = Math.min(ring === 'major' ? 44 : 38, size * (ring === 'major' ? 0.16 : 0.132));
        const color = selected ? palette.onAccent : palette.ink;
        return <Pressable key={ring + index} accessibilityRole="button" accessibilityState={{ selected }}
          accessibilityLabel={[label, t[ring], numeral, index === sector && ring === oppositeRing ? t.relative : undefined].filter(Boolean).join(', ')}
          onPress={() => onSelect({ sector: index, mode: ring })}
          style={[circleStyles.label, { width, left: x - width / 2, top: y - 16 }]}>
          <Text maxFontSizeMultiplier={1.12} numberOfLines={1} style={[circleStyles.name,
            { color, fontSize: size < 320 ? (ring === 'major' ? 15 : 12) : (ring === 'major' ? 17 : 14) }]}>{label}</Text>
          {numeral && <Text maxFontSizeMultiplier={1.1} style={[circleStyles.numeral, { color }]}>{numeral}</Text>}
        </Pressable>;
      }))}
    </>}
  </View>;
}

export function FifthsGuide({ language, selection, onSelect, openPractice, playChords, stopPlayback, step }: CircleProps & {
  openPractice: (chords: readonly NamedChord[]) => void;
  playChords?: (chords: readonly NamedChord[]) => void;
  stopPlayback: () => void;
  step?: number;
}) {
  const styles = useHarmonyStyles();
  const { palette } = useTheme();
  const t = fifthsText[language];
  const relativeMode = selection.mode === 'major' ? 'minor' : 'major';
  const relative = fifthsKeyRoot({ ...selection, mode: relativeMode }) + (relativeMode === 'minor' ? 'm' : '');
  const pattern = selection.pattern ?? 0;
  const keyChords = fifthsKeyChords(selection);
  const progressions = fifthsProgressions(selection);
  const current = progressions[pattern] ?? progressions[0];

  return <>
    <View style={styles.card}>
      <View style={styles.line}>
        <Text style={[styles.secondary, circleStyles.legendText]}>↶ {t.flatSide}</Text>
        <Text style={[styles.secondary, circleStyles.legendText]}>{t.sharpSide} ↷</Text>
      </View>
      <CircleOfFifths language={language} selection={selection} onSelect={next => {
        stopPlayback();
        onSelect({ ...next, pattern: next.mode === selection.mode ? pattern : 0 });
      }} />
      <Text accessibilityLiveRegion="polite" style={styles.body}>{t.relative} · {relative}</Text>
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.keyChords}</Text>
      <View style={styles.choices}>
        {keyChords.map(chord => <View key={chord.roman} style={[styles.chip, ['I', 'i', 'IV', 'iv', 'V', 'v'].includes(chord.roman)
          && { backgroundColor: palette.warningSurface }]}>
          <Text style={styles.secondary}>{chord.roman}</Text>
          <Text style={styles.body}>{chord.label}</Text>
        </View>)}
      </View>
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t.progression}</Text>
      {progressions.length > 1 && <HarmonyChoices options={progressions.map(({ formula }, index) => ({ value: String(index), label: formula }))}
        selected={[String(pattern)]}
        onSelect={value => { stopPlayback(); onSelect({ ...selection, pattern: Number(value) }); }} />}
      {progressions.length === 1 && <Text style={styles.body}>{current.formula}</Text>}
      <View style={styles.choices}>
        {current.chords.map((chord, index) => <View key={index} style={[styles.chip, step === index && styles.selected]}>
          <Text style={step === index ? styles.selectedLabel : styles.body}>{chord.label}</Text>
        </View>)}
      </View>
      {selection.mode === 'minor' && <Text style={styles.secondary}>{t.dominantHint}</Text>}
      {playChords && <PathButton secondary onPress={() => playChords(current.chords)}>
        {step === undefined ? t.listen : metronomeTranslations[language].stop}
      </PathButton>}
      <PathButton onPress={() => { stopPlayback(); openPractice(current.chords); }}>{t.practice}</PathButton>
    </View>
  </>;
}

const circleStyles = StyleSheet.create({
  fig: { width: '100%', maxWidth: 420, aspectRatio: 1, alignSelf: 'center' },
  ring: { position: 'absolute', overflow: 'hidden' },
  wedge: { position: 'absolute', width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  spoke: { width: StyleSheet.hairlineWidth, position: 'absolute', top: 0 },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  centerKey: { fontSize: 29, fontWeight: '800' },
  centerMode: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  label: { position: 'absolute', height: 32, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '700' },
  numeral: { fontSize: 9, fontWeight: '700', marginTop: -1 },
  legendText: { flexShrink: 1 },
});
