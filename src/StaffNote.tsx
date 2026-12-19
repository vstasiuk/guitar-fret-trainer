import { Image, StyleSheet, Text, View } from 'react-native';

import { themedStyles, useTheme } from './theme';
import { staffPlacement } from './staff';

const staffLines = [0, 2, 4, 6, 8];
const halfStep = 4;
const trebleClef = require('../assets/treble-clef.png');
const staffWidth = 84;
const noteCenter = 58;
const compactScale = 0.72;

type Props = {
  placement: ReturnType<typeof staffPlacement>;
  label?: string;
  color?: string;
  compact?: boolean;
  range?: { lowest: number; highest: number };
};

export function StaffNote({ placement, label, color, compact, range }: Props) {
  const styles = useStyles();
  const { mode, palette } = useTheme();
  const noteColor = mode === 'dark' ? '#FFFFFF' : color ?? palette.ink;
  const scale = compact ? compactScale : 1;
  const top = Math.max(14, ((range?.highest ?? placement.step) - 8) * halfStep + 9);
  const height = top + 8 * halfStep + Math.max(24, -(range?.lowest ?? placement.step) * halfStep + 9);
  const stepTop = (step: number) => top + (8 - step) * halfStep;
  const noteTop = stepTop(placement.step);

  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      style={{ width: staffWidth * scale, height: height * scale }}
    >
      <View style={[styles.sheet, { height }, compact && styles.compact]}>
        {staffLines.map((step) => <View key={step} style={[styles.line, { top: stepTop(step) }]} />)}
        <Image accessible={false} source={trebleClef} style={[styles.clef, { top: top - 8 }]} />
        <Text accessible={false} importantForAccessibility="no" allowFontScaling={false}
          style={[styles.octave, { top: top + 44 }]}>8</Text>
        {placement.ledgerLines.map((step) => (
          <View key={step} style={[styles.line, styles.ledger, { top: stepTop(step) }]} />
        ))}
        {placement.accidental && (
          <Text allowFontScaling={false} style={[styles.accidental, { top: noteTop - 10, color: mode === 'dark' ? noteColor : palette.ink }]}>
            {placement.accidental}
          </Text>
        )}
        <View style={[styles.note, { top: noteTop - 4, borderColor: noteColor }]} />
      </View>
    </View>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  sheet: { width: staffWidth, backgroundColor: palette.surface, borderRadius: 6, position: 'relative' },
  compact: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top left', transform: [{ scale: compactScale }] },
  line: { position: 'absolute', height: 1, left: 4, width: staffWidth - 8, backgroundColor: palette.secondary },
  ledger: { left: noteCenter - 10, width: 20 },
  clef: { position: 'absolute', left: 8, width: 24, height: 52, tintColor: palette.ink },
  octave: {
    position: 'absolute', left: 8, width: 24, textAlign: 'center',
    color: palette.ink, fontSize: 10, lineHeight: 12, includeFontPadding: false,
  },
  accidental: {
    position: 'absolute', left: 35, width: 12, height: 20, textAlign: 'center',
    fontSize: 16, lineHeight: 20, includeFontPadding: false, color: palette.ink,
  },
  note: {
    position: 'absolute', left: noteCenter - 7, width: 14, height: 9,
    backgroundColor: palette.surface, borderRadius: 8, borderWidth: 2,
  },
}));
