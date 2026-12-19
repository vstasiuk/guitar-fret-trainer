import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { finishLearningStep, normalizeLearningProgress } from './learningPath';
import type { LearningProgress, LearningStep } from './learningPath';
import { progressKeys } from './progressStorageKeys';
import { queueProgressOperation, waitForProgressWrites } from './progressStorageQueue';

async function readProgress() {
  const raw = await AsyncStorage.getItem(progressKeys.learningPath);
  return normalizeLearningProgress(raw === null ? null : JSON.parse(raw));
}

export function useLearningProgress(revision: number) {
  const [progress, setProgress] = useState<LearningProgress>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void waitForProgressWrites().then(readProgress).then(value => {
      if (active) {
        setProgress(value);
        setError(false);
      }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [attempt, revision]);

  async function save(step?: LearningStep) {
    const updated = await queueProgressOperation(async () => {
      const current = await readProgress();
      const next = step ? finishLearningStep(current, step) : { ...current, started: true };
      if (next.started !== current.started || next.completed.length !== current.completed.length) {
        await AsyncStorage.setItem(progressKeys.learningPath, JSON.stringify(next));
      }
      return next;
    });
    setProgress(updated);
    return updated;
  }
  return { progress, error, retry: () => setAttempt(value => value + 1), save };
}
