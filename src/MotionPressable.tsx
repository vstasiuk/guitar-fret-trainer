import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable } from 'react-native';
import type { PressableProps } from 'react-native';
import { useReducedSectionMotion } from './sectionMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function MotionPressable({ disabled, style, onPressIn, onPressOut, ...props }: PressableProps) {
  const reducedMotion = useReducedSectionMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (disabled || reducedMotion) scale.setValue(1);
    return () => scale.stopAnimation();
  }, [disabled, reducedMotion, scale]);

  function animate(toValue: number, duration: number) {
    if (disabled || reducedMotion) return;
    Animated.timing(scale, {
      toValue, duration, easing: Easing.out(Easing.quad), useNativeDriver: true, isInteraction: false,
    }).start();
  }

  return <AnimatedPressable {...props} disabled={disabled}
    style={[typeof style === 'function' ? style({ pressed: pressed && !disabled }) : style,
      reducedMotion && pressed && !disabled && typeof style !== 'function' && { opacity: 0.76 },
      !reducedMotion && { transform: [{ scale }] }]}
    onPressIn={event => {
      if (typeof style === 'function' || reducedMotion) setPressed(true);
      animate(0.96, 80);
      onPressIn?.(event);
    }}
    onPressOut={event => {
      setPressed(false);
      animate(1, 130);
      onPressOut?.(event);
    }} />;
}
