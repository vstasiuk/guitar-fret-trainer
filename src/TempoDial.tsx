import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { AndroidHaptics, performAndroidHapticsAsync, selectionAsync } from 'expo-haptics';
import { maxTempo, minTempo, tempo } from './metronome';
import { isTempoDialTouch, tempoAfterRotation, tempoDialAngle } from './tempoDialMath';
import { themedStyles } from './theme';

const diameter = 164;
const touchPadding = 6;
const touchSize = diameter + 2 * touchPadding;
const tickCount = 32;
const minHapticInterval = 48;
const androidDialTick = Number(Platform.Version) >= 34 ? AndroidHaptics.Segment_Frequent_Tick : AndroidHaptics.Clock_Tick;
const tickSpacing = 360 / tickCount;
const ticks = Array.from({ length: tickCount }, (_, index) => {
  const degrees = index * tickSpacing;
  return { degrees, ...dialPosition(degrees, 42), major: index % 4 === 0 };
});

function dialPosition(degrees: number, radiusPercent: number) {
  const radians = degrees * Math.PI / 180;
  return {
    left: `${50 + radiusPercent * Math.sin(radians)}%` as const,
    top: `${50 - radiusPercent * Math.cos(radians)}%` as const,
  };
}

type Gesture = {
  offsetX: number;
  offsetY: number;
  angle: number | undefined;
  time: number;
  lastHapticTime: number;
  bpm: number;
};

export function TempoDial({ bpm, preview, label, hint, disabled, onPreview, onCommit, onAdjustingChange, transport }: {
  bpm: number;
  preview: number | undefined;
  label: string;
  hint: string;
  disabled: boolean;
  onPreview: (bpm: number | undefined) => void;
  onCommit: (bpm: number) => void;
  onAdjustingChange: (adjusting: boolean) => void;
  transport: ReactNode;
}) {
  const styles = useStyles();
  const gesture = useRef<Gesture | undefined>(undefined);
  const hapticsAvailable = useRef(Platform.OS === 'ios' || Platform.OS === 'android');
  const displayedBpm = preview ?? bpm;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' || !gesture.current) return;
      gesture.current = undefined;
      onPreview(undefined);
      onAdjustingChange(false);
    });
    return () => {
      subscription.remove();
      if (gesture.current) onAdjustingChange(false);
    };
  }, [onAdjustingChange, onPreview]);

  function finish(commit: boolean) {
    const previous = gesture.current;
    if (!previous) return;
    gesture.current = undefined;
    onAdjustingChange(false);
    onPreview(undefined);
    if (commit && !disabled) onCommit(tempo(previous.bpm));
  }

  const amount = (displayedBpm - minTempo) / (maxTempo - minTempo);
  return <View style={styles.dial}>
    <View pointerEvents="none" style={styles.face}>
      <View style={styles.rim} />
      {ticks.map(({ degrees, left, top, major }, index) => (
        <View key={degrees} style={[styles.tick, { left, top, transform: [{ rotate: `${degrees}deg` }] },
          major && styles.majorTick, index / (tickCount - 1) <= amount && styles.filledTick]} />
      ))}
      <View style={[styles.marker, dialPosition((360 - tickSpacing) * amount, 34)]} />
    </View>
    <View
      collapsable={false}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      accessibilityValue={{ min: minTempo, max: maxTempo, now: displayedBpm, text: `${displayedBpm} BPM` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={event => {
        if (disabled || gesture.current) return;
        const action = event.nativeEvent.actionName;
        if (action === 'increment' || action === 'decrement') onCommit(tempo(bpm + (action === 'increment' ? 1 : -1)));
      }}
      onStartShouldSetResponder={({ nativeEvent: touch }) => !disabled
        && touch.touches.length === 1 && isTempoDialTouch(touch.locationX, touch.locationY, touchSize)}
      onResponderGrant={({ nativeEvent: touch }) => {
        // Keep one coordinate system when the finger moves beyond the ring.
        gesture.current = {
          offsetX: touch.locationX - touch.pageX,
          offsetY: touch.locationY - touch.pageY,
          angle: tempoDialAngle(touch.locationX, touch.locationY, touchSize),
          time: touch.timestamp,
          lastHapticTime: -Infinity,
          bpm,
        };
        onPreview(bpm);
        onAdjustingChange(true);
        // Tell React Native to block native parents from intercepting this touch.
        return true;
      }}
      onResponderReject={() => finish(false)}
      onTouchStart={({ nativeEvent: touch }) => { if (touch.touches.length > 1) finish(false); }}
      onResponderMove={({ nativeEvent: touch }) => {
        const current = gesture.current;
        if (!current || disabled) return;
        if (touch.touches.length > 1) {
          finish(false);
          return;
        }
        const angle = tempoDialAngle(touch.pageX + current.offsetX, touch.pageY + current.offsetY, touchSize);
        if (angle !== undefined && current.angle !== undefined) {
          const next = tempoAfterRotation(current.bpm, current.angle, angle, touch.timestamp - current.time);
          const nextBpm = tempo(next);
          if (nextBpm !== tempo(current.bpm)) {
            onPreview(nextBpm);
            if (hapticsAvailable.current && touch.timestamp - current.lastHapticTime >= minHapticInterval) {
              current.lastHapticTime = touch.timestamp;
              const feedback = Platform.OS === 'android' ? performAndroidHapticsAsync(androidDialTick) : selectionAsync();
              void feedback.catch(() => { hapticsAvailable.current = false; });
            }
          }
          current.bpm = next;
        }
        current.angle = angle;
        current.time = touch.timestamp;
      }}
      onResponderRelease={() => finish(true)}
      onResponderTerminationRequest={() => !gesture.current}
      onResponderTerminate={() => finish(false)}
      style={StyleSheet.absoluteFill}
    />
    <View pointerEvents="box-none" style={styles.transport}>{transport}</View>
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  dial: { width: touchSize, height: touchSize, alignSelf: 'center' },
  face: { position: 'absolute', width: diameter, height: diameter, top: touchPadding, left: touchPadding,
    borderWidth: 1, borderColor: palette.border, borderRadius: diameter / 2, backgroundColor: palette.tint },
  rim: { position: 'absolute', top: '19%', right: '19%', bottom: '19%', left: '19%', borderRadius: 999,
    borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  tick: { position: 'absolute', width: 2, height: 6, marginLeft: -1, marginTop: -3, borderRadius: 1, backgroundColor: palette.secondary },
  majorTick: { height: 10, marginTop: -5 },
  filledTick: { backgroundColor: palette.accent, width: 4, marginLeft: -2, borderRadius: 2 },
  marker: { position: 'absolute', width: 10, height: 10, marginLeft: -5, marginTop: -5, borderRadius: 5, backgroundColor: palette.accent },
  transport: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
}));
