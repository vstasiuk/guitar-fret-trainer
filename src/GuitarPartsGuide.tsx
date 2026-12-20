import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { expandedLabels } from './expandedTheory';
import { guitarDiagramHeight, guitarPartsDiagram } from './guitarPartsDiagram';
import type { Language } from './music';
import { themedStyles } from './theme';

const numberSize = 24;
const pointSize = 7;

export function GuitarPartsGuide({ language }: { language: Language }) {
  const styles = useStyles();
  const labels = expandedLabels[language];
  const [part, setPart] = useState(0);
  const [diagramWidth, setDiagramWidth] = useState(0);
  const diagram = diagramWidth ? guitarPartsDiagram(diagramWidth) : undefined;

  return <>
    <View style={styles.card}>
      <View style={styles.illustration} onLayout={({ nativeEvent }) => setDiagramWidth(nativeEvent.layout.width)}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.bout} />
        <View style={styles.upperBout} />
        <View style={styles.waist} />
        {diagram && <>
          <View style={[styles.rosette, diagram.rosette]} />
          <View style={[styles.bridge, diagram.bridge]} />
        </>}
        <View style={styles.neck}>
          {[18, 36, 52, 66, 79, 90].map(left => <View key={left} style={[styles.fret, { left: `${left}%` }]} />)}
        </View>
        <View style={styles.headstock}>
          {[7, 16, 25].map(top => <View key={top} style={[styles.peg, { top }]} />)}
        </View>
        <View style={styles.nut} />
        {[62, 64, 66, 68, 70, 72].map(top => <View key={top} style={[styles.string, { top }]} />)}
        {diagram?.callouts.map(({ x, labelY, pointY }, index) => {
          const active = index === part;
          const top = Math.min(labelY, pointY);
          const height = Math.abs(pointY - labelY);
          return <View key={index} style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <View pointerEvents="none" style={[styles.leader, { left: x - 1.5, top, height }]}>
              <View style={[styles.leaderInk, active && styles.activeLeader]} />
            </View>
            <View pointerEvents="none" style={[styles.point, { left: x - pointSize / 2, top: pointY - pointSize / 2 },
              active && styles.activePoint]} />
            <Pressable accessible={false} onPress={() => setPart(index)} hitSlop={10}
              style={[styles.marker, { left: x - numberSize / 2, top: labelY - numberSize / 2 }, active && styles.active]}>
              <Text allowFontScaling={false} style={[styles.markerText, active && styles.activeText]}>{index + 1}</Text>
            </Pressable>
          </View>;
        })}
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
        <Image source={require('../assets/griffon-vulture.png')} style={styles.vulture} resizeMode="contain" />
        <View style={styles.memoryStrings}>
          {[0, 2, 4, 6, 8, 10].map(top => <View key={top} style={[styles.memoryString, { top }]} />)}
        </View>
        <Text allowFontScaling={false} style={styles.drum}>🥁</Text>
      </View>
      <Text style={styles.body}>{labels.memory}</Text>
    </View>
  </>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  card: { backgroundColor: p.surface, borderRadius: radius.md, padding: space.md, gap: space.sm },
  illustration: { position: 'relative', height: guitarDiagramHeight, width: '100%', maxWidth: 460, alignSelf: 'center' },
  bout: { position: 'absolute', left: '1%', top: 23, width: '32%', height: 92, borderRadius: 48, backgroundColor: '#BD7738' },
  upperBout: { position: 'absolute', left: '17%', top: 32, width: '29%', height: 74, borderRadius: 40, backgroundColor: '#BD7738' },
  waist: { position: 'absolute', left: '14%', right: '62%', top: 41, height: 56, backgroundColor: '#BD7738' },
  bridge: { position: 'absolute', borderRadius: 3, backgroundColor: '#462C21' },
  rosette: { position: 'absolute', borderWidth: 3, borderColor: '#E8BD78', backgroundColor: '#39271F' },
  neck: { position: 'absolute', left: '42%', right: '20%', top: 58, height: 20, borderRadius: 2, backgroundColor: '#583323' },
  fret: { position: 'absolute', width: 1, height: 20, backgroundColor: '#DDB99F' },
  nut: { position: 'absolute', right: '20%', top: 57, width: 3, height: 22, backgroundColor: '#FFEBCA' },
  headstock: { position: 'absolute', right: '3%', top: 50, width: '17%', height: 36, borderRadius: 8, backgroundColor: '#93572A' },
  peg: { position: 'absolute', left: 4, right: 4, height: 3, borderRadius: 2, backgroundColor: '#FFDEAA' },
  string: { position: 'absolute', left: '18%', right: '5%', height: StyleSheet.hairlineWidth, backgroundColor: '#FFF0C6' },
  leader: { position: 'absolute', width: 3, backgroundColor: p.surface, alignItems: 'center' },
  leaderInk: { width: 1, flex: 1, backgroundColor: p.secondary },
  activeLeader: { width: 2, backgroundColor: p.accent },
  point: { position: 'absolute', width: pointSize, height: pointSize, borderRadius: pointSize / 2,
    backgroundColor: p.surface, borderColor: p.ink, borderWidth: 1 },
  activePoint: { backgroundColor: p.gold, borderColor: p.ink },
  marker: { position: 'absolute', height: numberSize, width: numberSize, borderRadius: numberSize / 2, borderWidth: 1, borderColor: p.secondary,
    backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' },
  markerText: { color: p.ink, fontWeight: '700', fontSize: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  part: { minHeight: 44, padding: space.sm, justifyContent: 'center', backgroundColor: p.tint, borderRadius: radius.sm },
  active: { backgroundColor: p.accent, borderColor: p.accent },
  activeText: { color: p.onAccent },
  heading: { ...type.button, color: p.ink },
  body: { ...type.body, color: p.ink },
  memoryPicture: { width: 240, height: 92, maxWidth: '100%', alignSelf: 'center' },
  drum: { position: 'absolute', left: 4, top: 12, fontSize: 60 },
  vulture: { position: 'absolute', width: '78%', height: '100%', right: 0, top: 0 },
  memoryStrings: { position: 'absolute', left: '20%', right: '23%', top: 48, height: 12,
    transform: [{ rotate: '-18deg' }] },
  memoryString: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth,
    backgroundColor: '#694C39', opacity: 0.75 },
}));
