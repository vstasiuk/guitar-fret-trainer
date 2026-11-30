import { Image, StyleSheet, Text, View } from 'react-native';

import type { Clef } from './music';
import { staffPlacement } from './staff';

const staffLines = [0, 2, 4, 6, 8];
const halfStep = 4;
const musicPaper = '#FFFCF3';
const clefImages = {
  treble: require('../assets/treble-clef.png'),
  bass: require('../assets/bass-clef.png'),
};
const staffWidth = 84;
const noteCenter = 58;

type Props = {
  placement: ReturnType<typeof staffPlacement>;
  clef: Clef;
  label?: string;
  color?: string;
};

export function StaffNote({ placement, clef, label, color }: Props) {
  const top = Math.max(14, (placement.step - 8) * halfStep + 9);
  const height = top + 8 * halfStep + Math.max(16, -placement.step * halfStep + 9);
  const stepTop = (step: number) => top + (8 - step) * halfStep;
  const noteTop = stepTop(placement.step);

  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      style={[styles.sheet, { height }]}
    >
      {staffLines.map((step) => <View key={step} style={[styles.line, { top: stepTop(step) }]} />)}
      <Image
        accessible={false}
        source={clefImages[clef]}
        style={[styles.clef, clef === 'treble' ? { top: top - 8, height: 52 } : { top: top - 1, height: 26 }]}
      />
      {placement.ledgerLines.map((step) => (
        <View key={step} style={[styles.line, styles.ledger, { top: stepTop(step) }]} />
      ))}
      {placement.accidental && (
        <Text allowFontScaling={false} style={[styles.accidental, { top: noteTop - 10 }]}>
          {placement.accidental}
        </Text>
      )}
      <View style={[styles.note, { top: noteTop - 4, borderColor: color ?? '#1C3127' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { width: staffWidth, backgroundColor: musicPaper, borderRadius: 6, position: 'relative' },
  line: { position: 'absolute', height: 1, left: 4, width: staffWidth - 8, backgroundColor: '#6A756B' },
  ledger: { left: noteCenter - 10, width: 20 },
  clef: { position: 'absolute', left: 8, width: 24 },
  accidental: {
    position: 'absolute', left: 35, width: 12, height: 20, textAlign: 'center',
    fontSize: 16, lineHeight: 20, includeFontPadding: false, color: '#1C3127',
  },
  note: {
    position: 'absolute', left: noteCenter - 7, width: 14, height: 9,
    backgroundColor: musicPaper, borderRadius: 8, borderWidth: 2,
  },
});
