import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { beatsInBar } from './metronome';
import type { MetronomeSettings } from './metronome';

type Beat = { beat: number; subdivision: number; bar: number };
const emptyBeat: Beat = { beat: -1, subdivision: -1, bar: 0 };
const native = requireOptionalNativeModule<{
  start(bpm: number, beats: number, subdivision: number, accent: boolean): Promise<void>;
  stop(): Promise<void>;
  addListener(event: 'onBeat', listener: (beat: Beat) => void): { remove(): void };
}>('Metronome');

let operations = Promise.resolve();
function enqueue(operation: () => Promise<void>) {
  const result = operations.then(operation);
  operations = result.catch(() => {});
  return result;
}

export function useMetronomePlayback() {
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [beat, setBeat] = useState(emptyBeat);
  const mounted = useRef(false);
  const generation = useRef(0);
  const active = useRef(false);
  const pending = useRef(false);

  const stop = useCallback(async () => {
    const needsStop = active.current || pending.current;
    generation.current++;
    active.current = false;
    pending.current = false;
    if (mounted.current) {
      setPlaying(false);
      setBusy(false);
      setBeat(emptyBeat);
    }
    if (needsStop) await enqueue(async () => { await native?.stop(); }).catch(() => {});
  }, []);

  useEffect(() => {
    mounted.current = true;
    const beats = native?.addListener('onBeat', value => { if (active.current) setBeat(value); });
    const lifecycle = AppState.addEventListener('change', state => { if (state !== 'active') void stop(); });
    return () => {
      mounted.current = false;
      beats?.remove();
      lifecycle.remove();
      void stop();
    };
  }, [stop]);

  async function start(settings: MetronomeSettings, restart = false) {
    if (!native || !mounted.current || pending.current || (!restart && active.current)) return;
    const token = ++generation.current;
    pending.current = true;
    active.current = false;
    setBusy(true);
    setError(false);
    setPlaying(false);
    setBeat(emptyBeat);
    try {
      await enqueue(async () => {
        if (token !== generation.current) return;
        active.current = true;
        await native.start(settings.bpm, beatsInBar(settings.meter), settings.subdivision, settings.accent);
      });
      if (token === generation.current) setPlaying(true);
    } catch {
      if (token === generation.current) {
        active.current = false;
        setError(true);
      }
    } finally {
      if (token === generation.current) {
        pending.current = false;
        setBusy(false);
      }
    }
  }

  return { available: !!native, playing, busy, error, beat, active, pending, start, stop };
}
