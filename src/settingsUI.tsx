import { useEffect, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, Switch, Text, View } from 'react-native';
import { MotionPressable } from './MotionPressable';

import { sectionMotionDuration, useAnimateSection, useReducedSectionMotion } from './sectionMotion';
import { themedStyles, useTheme } from './theme';

export function SettingsIcon({ symbol }: { symbol: string | ReactElement }) {
  const ui = useSettingsStyles();
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={ui.icon}>{typeof symbol === 'string' ? <Text style={ui.iconText}>{symbol}</Text> : symbol}</View>;
}
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  const ui = useSettingsStyles();
  return <View style={ui.group}><Text accessibilityRole="header" style={ui.sectionTitle}>{title}</Text><View style={ui.card}>{children}</View></View>;
}
export function CollapsibleSettingsGroup({ title, icon, summary, initiallyExpanded = true, children }: {
  title: string;
  icon: string;
  summary?: string;
  initiallyExpanded?: boolean;
  children: ReactNode;
}) {
  const ui = useSettingsStyles();
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const animateSection = useAnimateSection();
  return <View style={ui.card}>
    <SettingsRow label={title} icon={icon} value={expanded ? undefined : summary} expanded={expanded} onPress={() => {
      animateSection();
      setExpanded(value => !value);
    }} />
    {expanded && <><SettingsDivider />{children}</>}
  </View>;
}
export function SettingsChevron({ expanded }: { expanded?: boolean }) {
  const ui = useSettingsStyles();
  const reducedMotion = useReducedSectionMotion();
  const [progress] = useState(() => new Animated.Value(expanded ? 1 : 0));

  useEffect(() => {
    const toValue = expanded ? 1 : 0;
    if (reducedMotion || expanded === undefined) {
      progress.setValue(toValue);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue,
      duration: sectionMotionDuration,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [expanded, progress, reducedMotion]);

  const rotation = expanded === undefined ? '-45deg' : reducedMotion
    ? expanded ? '225deg' : '45deg'
    : progress.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '225deg'] });
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={ui.chevron}>
    <Animated.View style={[ui.chevronStroke, { transform: [{ rotate: rotation }] }]} />
  </View>;
}
export function SettingsDivider() {
  const ui = useSettingsStyles();
  return <View style={ui.divider} />;
}
export function SettingsLabel({ icon, label }: { icon: string; label: string }) {
  const ui = useSettingsStyles();
  return <View style={ui.row}><SettingsIcon symbol={icon} /><Text style={ui.label}>{label}</Text></View>;
}
export function ThemedSwitch(props: ComponentProps<typeof Switch>) {
  const { palette } = useTheme();
  return <Switch {...props} trackColor={{ false: palette.switchTrack, true: palette.accent }}
    thumbColor={props.value ? palette.onAccent : palette.switchThumb} ios_backgroundColor={palette.switchTrack} />;
}
export function SettingsSwitch({ label, icon, value, onChange }: { label: string; icon: string; value: boolean; onChange: (v: boolean) => void }) {
  const ui = useSettingsStyles();
  const { palette } = useTheme();
  return <View style={ui.row}><SettingsIcon symbol={icon} /><Text style={ui.label}>{label}</Text><Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ false: palette.switchTrack, true: palette.accent }} thumbColor={palette.switchThumb} ios_backgroundColor="#C5C9BE" /></View>;
}
export function SettingsRow({ label, icon, value, onPress, disabled, expanded }: { label: string; icon: string | ReactElement; value?: string; onPress?: () => void; disabled?: boolean; expanded?: boolean }) {
  const ui = useSettingsStyles();
  const body = <><SettingsIcon symbol={icon} /><View style={ui.rowCopy}><Text style={ui.rowLabel}>{label}</Text>{value !== undefined && <Text style={ui.muted}>{value}</Text>}</View>{onPress && <SettingsChevron expanded={expanded} />}</>;
  return onPress ? <MotionPressable accessibilityRole="button" accessibilityLabel={value ? label + ', ' + value : label} accessibilityState={{ disabled, expanded }} disabled={disabled} onPress={onPress} style={({ pressed }) => [ui.row, (pressed || disabled) && { opacity: 0.6 }]}>{body}</MotionPressable> : <View style={ui.row}>{body}</View>;
}
export function SettingsSegments<T extends string>({ options, value, onChange, vertical }: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  vertical?: boolean;
}) {
  const ui = useSettingsStyles();
  const { palette } = useTheme();
  return <View style={[ui.segments, vertical && ui.verticalSegments]}>{options.map(option => {
    const selected = option.value === value;
    return <MotionPressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: selected }}
      onPress={() => onChange(option.value)} style={({ pressed }) => [ui.segment, vertical && ui.verticalSegment,
        selected && ui.segmentSelected, pressed && { opacity: .75 }]}>
      <Text style={[ui.segmentText, selected && { color: palette.onAccent }]}>{option.label}</Text>
    </MotionPressable>;
  })}</View>;
}
export const useSettingsStyles = themedStyles(palette => StyleSheet.create({
  group: { gap: 5 },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: palette.secondary, marginLeft: 4, marginTop: 4 },
  card: { padding: 10, gap: 7, borderRadius: 18, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.tint },
  iconText: { color: palette.accent, fontSize: 19, fontWeight: '600' },
  label: { color: palette.ink, fontSize: 16, fontWeight: '600', flexShrink: 1, flexGrow: 1 },
  rowCopy: { flex: 1, alignSelf: 'stretch', justifyContent: 'center', gap: 3 },
  rowLabel: { color: palette.ink, fontSize: 16, fontWeight: '600', includeFontPadding: false },
  muted: { color: palette.secondary, fontSize: 14 },
  chevron: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  chevronStroke: { width: 9, height: 9, borderRightWidth: 1.8, borderBottomWidth: 1.8, borderColor: palette.secondary },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: palette.border },
  segments: { backgroundColor: palette.tint, borderRadius: 12, padding: 4, gap: 4, flexDirection: 'row', flexWrap: 'wrap' },
  verticalSegments: { flexDirection: 'column', flexWrap: 'nowrap' },
  segment: { flexGrow: 1, flexBasis: 90, minHeight: 44, paddingVertical: 8, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center', borderRadius: 9 },
  verticalSegment: { flexGrow: 0, flexBasis: 'auto' },
  segmentSelected: { backgroundColor: palette.accent },
  segmentText: { color: palette.ink, fontSize: 14, fontWeight: '600', textAlign: 'center' },
}));
