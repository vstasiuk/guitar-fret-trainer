import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, AppState, Platform, StyleSheet, View } from 'react-native';
import { AndroidHaptics, impactAsync, ImpactFeedbackStyle, performAndroidHapticsAsync } from 'expo-haptics';
import { maxTempo, minTempo, tempo } from './metronome';
import { isTempoDialTouch, tempoAfterRotation, tempoDialAngle,
  tempoDialDelta, tempoDialDetent, tempoDialDetents } from './tempoDialMath';
import { themedStyles } from './theme';

const diameter = 156;
const outerDiameter = 184;
const touchPadding = 6;
const touchSize = outerDiameter + 2 * touchPadding;
const faceInset = (touchSize - diameter) / 2;
const minHapticInterval = 48;
const tickSpacing = 360 / tempoDialDetents;
const ticks = Array.from({ length: tempoDialDetents }, (_, index) => {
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
  startRotation: number;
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
  const ringRotation = useRef(0);
  const [ringAnimation] = useState(() => new Animated.Value(0));
  const ringTransform = useMemo(() =>
    ringAnimation.interpolate({ inputRange: [0, 1], outputRange: ['0rad', '1rad'] }), [ringAnimation]);
  const displayedBpm = preview ?? bpm;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' || !gesture.current) return;
      ringRotation.current = gesture.current.startRotation;
      ringAnimation.setValue(ringRotation.current);
      gesture.current = undefined;
      onPreview(undefined);
      onAdjustingChange(false);
    });
    return () => {
      subscription.remove();
      if (gesture.current) onAdjustingChange(false);
    };
  }, [onAdjustingChange, onPreview, ringAnimation]);

  function finish(commit: boolean) {
    const previous = gesture.current;
    if (!previous) return;
    gesture.current = undefined;
    onAdjustingChange(false);
    onPreview(undefined);
    if (commit && !disabled) onCommit(tempo(previous.bpm));
    else {
      ringRotation.current = previous.startRotation;
      ringAnimation.setValue(ringRotation.current);
    }
  }

  const amount = (displayedBpm - minTempo) / (maxTempo - minTempo);
  return <View style={styles.dial}>
    <Animated.View pointerEvents="none" style={[styles.outerRing, { transform: [{ rotate: ringTransform }] }]}>
      {ticks.map(({ degrees, major }, index) => (
        <View key={degrees} style={[styles.notch, dialPosition(degrees, 47.25),
          { transform: [{ rotate: `${degrees}deg` }] }, major && styles.majorNotch, index === 0 && styles.gripMark]} />
      ))}
    </Animated.View>
    <View pointerEvents="none" style={styles.face}>
      <View style={styles.rim} />
      {ticks.map(({ degrees, left, top, major }, index) => (
        <View key={degrees} style={[styles.tick, { left, top, transform: [{ rotate: `${degrees}deg` }] },
          major && styles.majorTick, index / (tempoDialDetents - 1) <= amount && styles.filledTick]} />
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
          startRotation: ringRotation.current,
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
          const previousRotation = ringRotation.current;
          const rotation = previousRotation + tempoDialDelta(current.angle, angle);
          ringRotation.current = rotation;
          ringAnimation.setValue(rotation);
          if (tempoDialDetent(rotation) !== tempoDialDetent(previousRotation) &&
            touch.timestamp - current.lastHapticTime >= minHapticInterval) {
            current.lastHapticTime = touch.timestamp;
            if (Platform.OS === 'android') void performAndroidHapticsAsync(AndroidHaptics.Clock_Tick).catch(() => {});
            if (Platform.OS === 'ios') void impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
          }
          const next = tempoAfterRotation(current.bpm, current.angle, angle, touch.timestamp - current.time);
          const nextBpm = tempo(next);
          if (nextBpm !== tempo(current.bpm)) onPreview(nextBpm);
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
  outerRing: { position: 'absolute', width: outerDiameter, height: outerDiameter, top: touchPadding, left: touchPadding,
    borderRadius: outerDiameter / 2, borderWidth: 1, borderColor: palette.dialNotch, backgroundColor: palette.dialRing },
  notch: { position: 'absolute', width: 2, height: 4, marginLeft: -1, marginTop: -2,
    borderRadius: 1, backgroundColor: palette.dialNotch },
  majorNotch: { height: 6, marginTop: -3 },
  face: { position: 'absolute', width: diameter, height: diameter, top: faceInset, left: faceInset,
    borderWidth: 1, borderColor: palette.border, borderRadius: diameter / 2, backgroundColor: palette.tint },
  rim: { position: 'absolute', top: '19%', right: '19%', bottom: '19%', left: '19%', borderRadius: 999,
    borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  tick: { position: 'absolute', width: 2, height: 6, marginLeft: -1, marginTop: -3, borderRadius: 1, backgroundColor: palette.secondary },
  majorTick: { height: 10, marginTop: -5 },
  filledTick: { backgroundColor: palette.warning, width: 4, marginLeft: -2, borderRadius: 2 },
  gripMark: { backgroundColor: palette.gold, width: 4, marginLeft: -2, borderRadius: 2 },
  marker: { position: 'absolute', width: 10, height: 10, marginLeft: -5, marginTop: -5, borderRadius: 5, backgroundColor: palette.accent },
  transport: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
}));
