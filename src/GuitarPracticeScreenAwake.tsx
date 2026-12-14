import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';

function subscribeToAppState(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

function isForeground() {
  return AppState.currentState === 'active';
}

function KeepPracticeScreenAwake() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

export function GuitarPracticeScreenAwake() {
  const foreground = useSyncExternalStore(subscribeToAppState, isForeground);
  return foreground ? <KeepPracticeScreenAwake /> : null;
}
