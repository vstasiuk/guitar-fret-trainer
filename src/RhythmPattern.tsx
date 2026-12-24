import { StyleSheet, Text, View } from 'react-native';
import type { Subdivision } from './metronome';
import { themedStyles } from './theme';

export function RhythmPattern({ pattern, subdivision, activeStep }: {
  pattern: readonly string[];
  subdivision: Subdivision;
  activeStep?: number;
}) {
  const styles = useStyles();
  const perRow = subdivision === 4 ? 8 : 4 * subdivision;
  const rows = Array.from({ length: Math.ceil(pattern.length / perRow) },
    (_, row) => pattern.slice(row * perRow, (row + 1) * perRow));

  return <View style={styles.grid}>
    {rows.map((strokes, row) => <View key={row} style={styles.row}>{strokes.map((stroke, column) => {
      const step = row * perRow + column;
      const division = step % subdivision;
      const count = division === 0 ? Math.floor(step / subdivision) + 1
        : subdivision === 4 ? ['', 'e', '+', 'a'][division] : '+';
      const current = activeStep === step;
      return <View key={step} style={[styles.stroke, current && styles.selected]}>
        <Text style={[styles.count, current && styles.selectedText]}>{count}</Text>
        <Text style={[styles.symbol, current && styles.selectedText]}>{stroke}</Text>
      </View>;
    })}</View>)}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  grid: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 6 },
  stroke: { flex: 1, alignItems: 'center', borderRadius: 7, paddingVertical: 5 },
  count: { color: palette.secondary, fontSize: 14, lineHeight: 20 },
  symbol: { color: palette.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  selected: { backgroundColor: palette.accent },
  selectedText: { color: palette.onAccent },
}));
