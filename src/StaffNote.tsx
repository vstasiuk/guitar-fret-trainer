import { Image, StyleSheet, Text, View } from 'react-native';

import { palette } from './design';
import { staffPlacement } from './staff';

const staffLines = [0, 2, 4, 6, 8];
const halfStep = 4;
const trebleClef = require('../assets/treble-clef.png');
const staffWidth = 84;
const noteCenter = 58;

type Props = {
  placement: ReturnType<typeof staffPlacement>;
  label?: string;
  color?: string;
};

export function StaffNote({ placement, label, color }: Props) {
  const top = Math.max(14, (placement.step - 8) * halfStep + 9);
  const height = top + 8 * halfStep + Math.max(24, -placement.step * halfStep + 9);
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
      <Image accessible={false} source={trebleClef} style={[styles.clef, { top: top - 8 }]} />
      <Text accessible={false} importantForAccessibility="no" allowFontScaling={false}
        style={[styles.octave, { top: top + 44 }]}>8</Text>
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
  sheet: { width: staffWidth, backgroundColor: palette.surface, borderRadius: 6, position: 'relative' },
  line: { position: 'absolute', height: 1, left: 4, width: staffWidth - 8, backgroundColor: '#6A756B' },
  ledger: { left: noteCenter - 10, width: 20 },
  clef: { position: 'absolute', left: 8, width: 24, height: 52 },
  octave: {
    position: 'absolute', left: 8, width: 24, textAlign: 'center',
    color: '#1C3127', fontSize: 10, lineHeight: 12, includeFontPadding: false,
  },
  accidental: {
    position: 'absolute', left: 35, width: 12, height: 20, textAlign: 'center',
    fontSize: 16, lineHeight: 20, includeFontPadding: false, color: '#1C3127',
  },
  note: {
    position: 'absolute', left: noteCenter - 7, width: 14, height: 9,
    backgroundColor: palette.surface, borderRadius: 8, borderWidth: 2,
  },
});
