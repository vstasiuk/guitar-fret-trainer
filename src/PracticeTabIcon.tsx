import { StyleSheet, View } from 'react-native';

export type PracticeTabIconName = 'practice' | 'theory' | 'progress' | 'settings';
const stroke = 1.75;

export function PracticeTabIcon({ name, color }: { name: PracticeTabIconName; color: string }) {
  const ink = { backgroundColor: color };
  const outline = { borderColor: color, borderWidth: stroke };

  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.icon}>
    {name === 'practice' && <>
      <View style={[styles.noteHead, outline]} />
      <View style={[styles.noteStem, ink]} />
      <View style={[styles.noteFlag, ink]} />
    </>}
    {name === 'theory' && <>
      <View style={[styles.leftPage, outline]} />
      <View style={[styles.rightPage, outline]} />
      <View style={[styles.bookLine, { left: 5 }, ink]} />
      <View style={[styles.bookLine, { right: 5 }, ink]} />
    </>}
    {name === 'progress' && [6, 10, 15].map((height, index) => (
      <View key={height} style={[styles.bar, { left: 3 + index * 6, height }, outline]} />
    ))}
    {name === 'settings' && [5, 10, 15].map((top, index) => (
      <View key={top} style={[styles.slider, { top }]}>
        <View style={[styles.sliderTrack, ink]} />
        <View style={[styles.sliderThumb, { left: index === 1 ? 10 : 4 }, ink]} />
      </View>
    ))}
  </View>;
}

const styles = StyleSheet.create({
  icon: { width: 22, height: 22 },
  noteHead: { position: 'absolute', left: 4, top: 13, width: 8, height: 6,
    borderRadius: 4, transform: [{ rotate: '-20deg' }] },
  noteStem: { position: 'absolute', left: 10, top: 3, width: stroke, height: 13, borderRadius: 1 },
  noteFlag: { position: 'absolute', left: 10, top: 5, width: 8, height: stroke, borderRadius: 1,
    transform: [{ rotate: '24deg' }] },
  leftPage: { position: 'absolute', left: 2, top: 4, width: 10, height: 14,
    borderTopLeftRadius: 2, borderTopRightRadius: 3, borderBottomLeftRadius: 2 },
  rightPage: { position: 'absolute', right: 2, top: 4, width: 10, height: 14,
    borderLeftWidth: 0, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  bookLine: { position: 'absolute', top: 9, width: 4, height: stroke, borderRadius: 1 },
  bar: { position: 'absolute', bottom: 3, width: 4, borderRadius: 1.25 },
  slider: { position: 'absolute', left: 3, right: 3, height: 4, justifyContent: 'center' },
  sliderTrack: { height: stroke, borderRadius: 1 },
  sliderThumb: { position: 'absolute', width: 4, height: 4, borderRadius: 1 },
});
