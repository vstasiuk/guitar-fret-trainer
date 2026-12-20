import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { expandedLabels } from './expandedTheory';
import type { Language } from './music';
import { themedStyles } from './theme';

const markers = [
  { left: '13%', top: 5 }, { left: '32%', top: 88 }, { left: '18%', top: 81 },
  { left: '57%', top: 68 }, { left: '77%', top: 20 }, { left: '89%', top: 72 },
] as const;

export function GuitarPartsGuide({ language }: { language: Language }) {
  const styles = useStyles();
  const labels = expandedLabels[language];
  const [part, setPart] = useState(0);

  return <>
    <View style={styles.card}>
      <View style={styles.illustration} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.bout} />
        <View style={styles.upperBout} />
        <View style={styles.waist} />
        <View style={styles.rosette} />
        <View style={styles.bridge} />
        <View style={styles.neck}>
          {[18, 36, 52, 66, 79, 90].map(left => <View key={left} style={[styles.fret, { left: `${left}%` }]} />)}
        </View>
        <View style={styles.headstock}>
          {[7, 16, 25].map(top => <View key={top} style={[styles.peg, { top }]} />)}
        </View>
        <View style={styles.nut} />
        {[48, 50, 52, 54, 56, 58].map(top => <View key={top} style={[styles.string, { top }]} />)}
        {markers.map((position, index) => <View key={index} style={[styles.marker, position, part === index && styles.active]}>
          <Text style={[styles.markerText, part === index && styles.activeText]}>{index + 1}</Text>
        </View>)}
      </View>
      <Text style={styles.body}>{labels.choosePart}</Text>
      <View style={styles.choices}>
        {labels.parts.map((name, index) => <Pressable key={name} accessibilityRole="button"
          accessibilityState={{ selected: index === part }}
          onPress={() => setPart(index)} style={[styles.part, index === part && styles.active]}>
          <Text style={[styles.body, index === part && styles.activeText]}>{index + 1}. {name}</Text>
        </Pressable>)}
      </View>
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{labels.mnemonic}</Text>
      <View style={styles.memoryPicture} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text allowFontScaling={false} style={styles.drum}>🥁</Text>
        <View style={styles.animalNeck}>
          <View style={styles.animalHead}><View style={styles.eye} /></View>
          {[26, 43, 61, 81, 101].map(left => <View key={left} style={[styles.patch, { left }]} />)}
        </View>
        {[28, 31, 34, 37, 40, 43].map(top => <View key={top} style={[styles.memoryString, { top }]} />)}
      </View>
      <Text style={styles.body}>{labels.memory}</Text>
    </View>
  </>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  card: { backgroundColor: p.surface, borderRadius: radius.md, padding: space.md, gap: space.sm },
  illustration: { position: 'relative', height: 116, width: '100%', maxWidth: 460, alignSelf: 'center' },
  bout: { position: 'absolute', left: '1%', top: 9, width: '32%', height: 92, borderRadius: 48, backgroundColor: '#BD7738' },
  upperBout: { position: 'absolute', left: '17%', top: 18, width: '29%', height: 74, borderRadius: 40, backgroundColor: '#BD7738' },
  waist: { position: 'absolute', left: '14%', right: '62%', top: 27, height: 56, backgroundColor: '#BD7738' },
  bridge: { position: 'absolute', left: '15%', top: 43, width: '6%', height: 23, borderRadius: 3, backgroundColor: '#462C21' },
  rosette: { position: 'absolute', left: '31%', top: 34, width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: '#E8BD78', backgroundColor: '#39271F' },
  neck: { position: 'absolute', left: '42%', right: '20%', top: 44, height: 20, borderRadius: 2, backgroundColor: '#583323' },
  fret: { position: 'absolute', width: 1, height: 20, backgroundColor: '#DDB99F' },
  nut: { position: 'absolute', right: '20%', top: 43, width: 3, height: 22, backgroundColor: '#FFEBCA' },
  headstock: { position: 'absolute', right: '3%', top: 36, width: '17%', height: 36, borderRadius: 8, backgroundColor: '#93572A' },
  peg: { position: 'absolute', left: 4, right: 4, height: 3, borderRadius: 2, backgroundColor: '#FFDEAA' },
  string: { position: 'absolute', left: '18%', right: '5%', height: StyleSheet.hairlineWidth, backgroundColor: '#FFF0C6' },
  marker: { position: 'absolute', height: 23, width: 23, borderRadius: 12, borderWidth: 1, borderColor: p.border,
    backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' },
  markerText: { color: p.ink, fontWeight: '700', fontSize: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  part: { minHeight: 44, padding: space.sm, justifyContent: 'center', backgroundColor: p.tint, borderRadius: radius.sm },
  active: { backgroundColor: p.accent, borderColor: p.accent },
  activeText: { color: p.onAccent },
  heading: { ...type.button, color: p.ink },
  body: { ...type.body, color: p.ink },
  memoryPicture: { width: 240, height: 77, maxWidth: '100%', alignSelf: 'center' },
  drum: { position: 'absolute', left: 4, top: -4, fontSize: 60 },
  animalNeck: { position: 'absolute', left: 54, right: 34, top: 23, height: 26, borderRadius: 11, backgroundColor: '#DDA452' },
  animalHead: { position: 'absolute', right: -19, top: -15, width: 36, height: 27, backgroundColor: '#E9B668', borderRadius: 10, transform: [{ rotate: '16deg' }] },
  eye: { position: 'absolute', right: 9, top: 6, width: 5, height: 5, borderRadius: 3, backgroundColor: '#39271F' },
  patch: { position: 'absolute', top: 5, height: 13, width: 10, borderRadius: 4, backgroundColor: '#A46133' },
  memoryString: { position: 'absolute', left: 42, right: 38, height: StyleSheet.hairlineWidth, backgroundColor: '#472B24' },
}));
