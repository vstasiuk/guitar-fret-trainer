import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import { MotionPressable } from './MotionPressable';
import { radius, space, type } from './design';
import { themedStyles } from './theme';

export function PathButton({ children, secondary, disabled, onPress }: {
  children: ReactNode; secondary?: boolean; disabled?: boolean; onPress: () => void;
}) {
  const styles = useStyles();
  return <MotionPressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.action, secondary && styles.secondary, (pressed || disabled) && styles.dim]}>
    <Text style={[styles.buttonLabel, secondary && styles.secondaryLabel]}>{children}</Text>
  </MotionPressable>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  action: { backgroundColor: p.accent, borderRadius: radius.md, minHeight: 48, padding: space.md,
    alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: p.tint },
  buttonLabel: { ...type.button, color: p.onAccent, textAlign: 'center' },
  secondaryLabel: { color: p.ink },
  dim: { opacity: 0.58 },
}));
