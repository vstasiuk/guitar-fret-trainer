import { useEffect, useEffectEvent, useState } from 'react';
import { AppState } from 'react-native';
import { GuitarPluckReader } from './guitarInput';
import { guitarRecorder, loadCalibration, requestGuitarPermission } from './guitarRecording';
import { DEFAULT_A4 } from './tuner';

type Status = 'starting' | 'listening' | 'denied' | 'error' | 'unavailable';

export function useGuitarPractice(enabled: boolean, stopPlayback: () => Promise<void> | undefined, onPitch: (pitch: number) => void) {
  const [status, setStatus] = useState<Status>('starting');
  const [attempt, setAttempt] = useState(0);
  const submitPitch = useEffectEvent(onPitch);
  const silencePlayback = useEffectEvent(stopPlayback);

  useEffect(() => {
    if (!enabled) {
      setStatus('starting');
      return;
    }
    const recorder = guitarRecorder;
    if (!recorder?.startPractice) {
      setStatus('unavailable');
      return;
    }

    let mounted = true;
    let starting = false;
    let running = false;
    let requesting = false;
    let failed = false;
    let granted = false;
    let generation = 0;
    let lastFrame = 0;
    let a4 = DEFAULT_A4;
    let reader = new GuitarPluckReader();
    const foreground = () => AppState.currentState === 'active';

    function stop() {
      generation++;
      if (running) void recorder?.stop().catch(() => {});
      running = false;
    }
    function fail(next: 'denied' | 'error') {
      failed = true;
      stop();
      setStatus(next);
    }
    async function start() {
      if (!mounted || !foreground() || starting || running || failed) return;
      starting = true;
      const token = ++generation;
      const current = () => mounted && token === generation && foreground();
      setStatus('starting');
      try {
        if (!granted) {
          requesting = true;
          granted = await requestGuitarPermission();
          requesting = false;
        }
        if (!mounted || token !== generation) return;
        if (!granted) { fail('denied'); return; }
        if (!current()) return;
        a4 = await loadCalibration().catch(() => DEFAULT_A4);
        await silencePlayback();
        if (!current()) return;
        reader = new GuitarPluckReader();
        lastFrame = Date.now();
        running = true;
        await recorder?.startPractice?.();
        if (current()) setStatus('listening');
      } catch {
        if (mounted && token === generation) fail('error');
      } finally {
        requesting = false;
        starting = false;
        if (mounted && !failed && !running && foreground()) void start();
      }
    }

    const subscription = recorder.addListener('onPitch', ({ frequency, level, failed: captureFailed }) => {
      if (!running || !foreground()) return;
      if (captureFailed) { fail('error'); return; }
      lastFrame = Date.now();
      const pitch = reader.push(frequency, level, a4);
      if (pitch !== undefined) submitPitch(pitch);
    });
    const lifecycle = AppState.addEventListener('change', state => {
      if (state === 'active') void start();
      else if (state === 'background' || !requesting) {
        stop();
        if (!failed) setStatus('starting');
      }
    });
    const watchdog = setInterval(() => {
      if (running && !starting && Date.now() - lastFrame > 2500) fail('error');
    }, 500);
    void start();
    return () => {
      mounted = false;
      subscription.remove();
      lifecycle.remove();
      clearInterval(watchdog);
      stop();
    };
  }, [enabled, attempt]);

  return { status, retry: () => setAttempt(value => value + 1) };
}
