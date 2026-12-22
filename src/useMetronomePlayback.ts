import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { MetronomeSettings } from './metronome';

type Beat = Pick<MetronomeSettings, 'meter' | 'accent'> & {
  beat: number;
  subdivision: number;
  divisions: number;
  bar: number;
  exercise: number;
};
const emptyBeat: Beat = { beat: -1, subdivision: -1, bar: 0, meter: '4/4', divisions: 1, accent: true, exercise: -1 };
type PlaybackSettings = MetronomeSettings & { exercise: number };
type PlaybackUpdate = PlaybackSettings & { onBeat: boolean };
type Configure = (bpm: number, meter: MetronomeSettings['meter'], divisions: number, accent: boolean, exercise: number) => Promise<void>;

const native = requireOptionalNativeModule<{
  startLive: Configure;
  update(...args: [...Parameters<Configure>, onBeat: boolean]): Promise<void>;
  stop(): Promise<void>;
  addListener<E extends 'onBeat' | 'onPlaybackError'>(event: E, listener: (event: E extends 'onBeat' ? Beat : object) => void): { remove(): void };
}>('Metronome');
const available = typeof native?.startLive === 'function' && typeof native.update === 'function';

let operations = Promise.resolve();
function enqueue(operation: () => Promise<void>) {
  const result = operations.then(operation);
  operations = result.catch(() => {});
  return result;
}

function playbackSettings(settings: MetronomeSettings, exercise?: number): PlaybackSettings {
  return { ...settings, exercise: exercise ?? -1 };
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
  const requested = useRef<PlaybackUpdate>(undefined);
  const updating = useRef(false);

  const stop = useCallback(async () => {
    const needsStop = active.current || pending.current;
    generation.current++;
    active.current = false;
    pending.current = false;
    requested.current = undefined;
    if (mounted.current) {
      setPlaying(false);
      setBusy(false);
      setBeat(emptyBeat);
    }
    if (needsStop) await enqueue(async () => { await native?.stop(); }).catch(() => {});
  }, []);

  useEffect(() => {
    mounted.current = true;
    const beats = available ? native?.addListener('onBeat', value => { if (active.current) setBeat(value); }) : undefined;
    const failures = available ? native?.addListener('onPlaybackError', () => {
      if (!active.current) return;
      setError(true);
      void stop();
    }) : undefined;
    const lifecycle = AppState.addEventListener('change', state => { if (state !== 'active') void stop(); });
    return () => {
      mounted.current = false;
      beats?.remove();
      failures?.remove();
      lifecycle.remove();
      void stop();
    };
  }, [stop]);

  async function start(settings: MetronomeSettings, exercise?: number) {
    if (!native || !available || !mounted.current || pending.current || active.current) return;
    const token = ++generation.current;
    const next = playbackSettings(settings, exercise);
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      await enqueue(async () => {
        if (token !== generation.current) return;
        active.current = true;
        await native.startLive(next.bpm, next.meter, next.subdivision, next.accent, next.exercise);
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

  const update = useCallback((settings: MetronomeSettings, exercise?: number, onBeat = false) => {
    if (!available || !native || !active.current || pending.current) return;
    requested.current = { ...playbackSettings(settings, exercise), onBeat };
    if (updating.current) return;
    updating.current = true;
    const token = generation.current;
    void enqueue(async () => {
      while (token === generation.current && requested.current) {
        const next = requested.current;
        requested.current = undefined;
        await native.update(next.bpm, next.meter, next.subdivision, next.accent, next.exercise, next.onBeat);
      }
    }).catch(() => {
      if (token === generation.current) {
        setError(true);
        void stop();
      }
    }).finally(() => {
      updating.current = false;
      const next = requested.current;
      if (next) update(next, next.exercise, next.onBeat);
    });
  }, [stop]);

  return { available, playing, busy, error, beat, active, pending, start, update, stop };
}
