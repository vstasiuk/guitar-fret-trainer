import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { maxTempo, minTempo, tempo } from './metronome';
import { tempoAfterRotation, tempoDialAngle } from './tempoDialMath';
import { themedStyles } from './theme';

const tickCount = 25;
const sweep = 280;
const ticks = Array.from({ length: tickCount }, (_, index) => {
  const degrees = sweep * (index / (tickCount - 1) - 0.5);
  return { degrees, ...dialPosition(degrees, 42), major: index % 6 === 0 };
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
  size: number;
  angle: number | undefined;
  time: number;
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
  const size = useRef(0);
  const gesture = useRef<Gesture | undefined>(undefined);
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
  return <View style={styles.dial} onLayout={event => {
    const width = event.nativeEvent.layout.width;
    if (width !== size.current) finish(false);
    size.current = width;
  }}>
    <View pointerEvents="none" style={styles.face}>
      <View style={styles.rim} />
      {ticks.map(({ degrees, left, top, major }, index) => (
        <View key={degrees} style={[styles.tick, { left, top, transform: [{ rotate: `${degrees}deg` }] },
          major && styles.majorTick, index / (tickCount - 1) <= amount && styles.filledTick]} />
      ))}
      <View style={[styles.marker, dialPosition(sweep * (amount - 0.5), 34)]} />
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
        && touch.touches.length === 1
        && Math.hypot(touch.locationX - size.current / 2, touch.locationY - size.current / 2) <= size.current / 2
        && tempoDialAngle(touch.locationX, touch.locationY, size.current) !== undefined}
      onResponderGrant={({ nativeEvent: touch }) => {
        // Keep one coordinate system when the finger moves beyond the ring.
        gesture.current = {
          offsetX: touch.locationX - touch.pageX,
          offsetY: touch.locationY - touch.pageY,
          size: size.current,
          angle: tempoDialAngle(touch.locationX, touch.locationY, size.current),
          time: touch.timestamp,
          bpm,
        };
        onPreview(bpm);
        onAdjustingChange(true);
      }}
      onTouchStart={({ nativeEvent: touch }) => { if (touch.touches.length > 1) finish(false); }}
      onResponderMove={({ nativeEvent: touch }) => {
        const current = gesture.current;
        if (!current || disabled) return;
        if (touch.touches.length > 1) {
          finish(false);
          return;
        }
        const angle = tempoDialAngle(touch.pageX + current.offsetX, touch.pageY + current.offsetY, current.size);
        if (angle !== undefined && current.angle !== undefined) {
          const next = tempoAfterRotation(current.bpm, current.angle, angle, touch.timestamp - current.time);
          if (tempo(next) !== tempo(current.bpm)) onPreview(tempo(next));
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
  dial: { width: '100%', maxWidth: 188, aspectRatio: 1, alignSelf: 'center' },
  face: { ...StyleSheet.absoluteFill, borderWidth: 1, borderColor: palette.border, borderRadius: 999, backgroundColor: palette.tint },
  rim: { position: 'absolute', top: '19%', right: '19%', bottom: '19%', left: '19%', borderRadius: 999,
    borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  tick: { position: 'absolute', width: 2, height: 6, marginLeft: -1, marginTop: -3, borderRadius: 1, backgroundColor: palette.secondary },
  majorTick: { height: 10, marginTop: -5 },
  filledTick: { backgroundColor: palette.accent, width: 4, marginLeft: -2, borderRadius: 2 },
  marker: { position: 'absolute', width: 10, height: 10, marginLeft: -5, marginTop: -5, borderRadius: 5, backgroundColor: palette.accent },
  transport: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
}));
