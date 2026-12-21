import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { strings } from './music';
import type { Settings } from './music';
import { themedStyles } from './theme';

export function HarmonyChoices<T extends string>({ options, selected, onSelect, disabled }: {
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  disabled?: boolean;
  onSelect: (value: T) => void;
}) {
  const styles = useHarmonyStyles();
  return <View style={styles.choices}>
    {options.map(({ value, label }) => {
      const active = selected.includes(value);
      return <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: active, disabled }} disabled={disabled}
        onPress={() => onSelect(value)} style={[styles.chip, active && styles.selected]}>
        <Text style={active ? styles.selectedLabel : styles.body}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

export function harmonyBoardSettings(settings: Settings): Settings {
  return { ...settings, mode: 'advanced', first: 0, last: 12, strings: strings.map(({ number }) => number) };
}

export const useHarmonyStyles = themedStyles(p => StyleSheet.create({
  card: { backgroundColor: p.surface, borderColor: p.border, borderWidth: 1, borderRadius: radius.lg, padding: space.md, gap: space.sm },
  heading: { ...type.heading, color: p.ink },
  body: { ...type.body, color: p.ink },
  secondary: { ...type.caption, color: p.secondary },
  good: { ...type.body, color: p.success },
  error: { ...type.body, color: p.error },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  chip: { minHeight: 44, minWidth: 44, paddingHorizontal: space.sm, paddingVertical: space.xs, justifyContent: 'center', alignItems: 'center', borderRadius: radius.sm, backgroundColor: p.tint },
  selected: { backgroundColor: p.accent },
  selectedLabel: { ...type.body, color: p.onAccent },
  example: { gap: space.xs, borderTopColor: p.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.sm },
  modal: { flex: 1, backgroundColor: p.background },
  scroll: { padding: space.md, gap: space.md },
}));
