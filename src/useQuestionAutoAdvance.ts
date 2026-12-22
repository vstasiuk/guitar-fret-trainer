import { useEffectEvent, useLayoutEffect } from 'react';
import { AppState } from 'react-native';

const feedbackDurationMs = 800;

export function useQuestionAutoAdvance(answeredQuestion: object | undefined, advance: () => void) {
  const advanceCurrent = useEffectEvent(advance);

  useLayoutEffect(() => {
    if (!answeredQuestion) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule() {
      clearTimeout(timer);
      if (AppState.currentState === 'active') {
        timer = setTimeout(() => {
          if (AppState.currentState === 'active') advanceCurrent();
        }, feedbackDurationMs);
      }
    }

    const subscription = AppState.addEventListener('change', schedule);
    schedule();
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [answeredQuestion]);
}
