import { StyleSheet, View } from 'react-native';
import { radius } from './design';
import { MotionPressable } from './MotionPressable';
import { themedStyles } from './theme';

export function ScreenBackButton({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return <MotionPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.icon}>
      <View style={styles.shaft} />
      <View style={styles.arrowhead} />
    </View>
  </MotionPressable>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  button: {
    width: 44, height: 44, flexShrink: 0, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.pill, backgroundColor: palette.tint, borderWidth: 1, borderColor: palette.border,
  },
  pressed: { opacity: 0.76 },
  icon: { width: 22, height: 22, justifyContent: 'center' },
  shaft: { marginLeft: 3, width: 17, height: 2, borderRadius: 1, backgroundColor: palette.accent },
  arrowhead: {
    position: 'absolute', top: 6, left: 3, width: 10, height: 10,
    borderTopWidth: 2, borderLeftWidth: 2, borderColor: palette.accent, transform: [{ rotate: '-45deg' }],
  },
}));
