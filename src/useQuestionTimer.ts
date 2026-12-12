import { useLayoutEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { Position } from './music';

export function useQuestionTimer(questions: Position[] | undefined, index: number | undefined, guitar: boolean, active: boolean) {
  const clock = useRef<{ elapsed?: number; since?: number }>({});
  useLayoutEffect(() => {
    clock.current = {};
  }, [questions, index, guitar]);

  useLayoutEffect(() => {
    if (!active) return;
    const state = clock.current;
    function update(running: boolean) {
      if (running) state.since ??= performance.now();
      else if (state.since !== undefined) {
        state.elapsed = (state.elapsed ?? 0) + performance.now() - state.since;
        state.since = undefined;
      }
    }
    update(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', appState => update(appState === 'active'));
    return () => {
      subscription.remove();
      update(false);
    };
  }, [questions, index, guitar, active]);

  return () => {
    const { elapsed, since } = clock.current;
    return since === undefined ? elapsed : Math.round((elapsed ?? 0) + performance.now() - since);
  };
}
