import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { nativeMetronomeSettings } from './metronome';
import type { MetronomeSettings } from './metronome';
import { nativeMetronomeTrack } from './metronomeTracks';
import type { MetronomeTrack } from './metronomeTracks';

type Beat = Pick<MetronomeSettings, 'meter'> & {
  beat: number;
  subdivision: number;
  divisions: number;
  bar: number;
  exercise: number;
  sound: number;
  block: number;
  bpm: number;
};
const emptyBeat: Beat = { beat: -1, subdivision: -1, bar: 0, meter: '4/4', divisions: 1, sound: 1, exercise: -1, block: -1, bpm: 0 };
type PlaybackSettings = MetronomeSettings & { exercise: number };
type PlaybackUpdate = PlaybackSettings & { onBeat: boolean };

const native = requireOptionalNativeModule<{
  startPattern(settings: string): Promise<void>;
  updatePattern(settings: string, onBeat: boolean): Promise<void>;
  startTrack(settings: string): Promise<void>;
  stop(): Promise<void>;
  addListener<E extends 'onBeat' | 'onPlaybackError' | 'onTrackEnd'>(event: E, listener: (event: E extends 'onBeat' ? Beat : object) => void): { remove(): void };
}>('Metronome');
const tracksAvailable = typeof native?.startTrack === 'function';
const available = typeof native?.startPattern === 'function' && typeof native.updatePattern === 'function';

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
  const trackActive = useRef(false);
  const pending = useRef(false);
  const requested = useRef<PlaybackUpdate>(undefined);
  const updating = useRef(false);

  const stop = useCallback(async () => {
    const needsStop = active.current || pending.current;
    generation.current++;
    active.current = false;
    pending.current = false;
    trackActive.current = false;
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
    const completion = tracksAvailable ? native?.addListener('onTrackEnd', () => {
      if (trackActive.current) void stop();
    }) : undefined;
    const lifecycle = AppState.addEventListener('change', state => { if (state !== 'active') void stop(); });
    return () => {
      mounted.current = false;
      beats?.remove();
      failures?.remove();
      completion?.remove();
      lifecycle.remove();
      void stop();
    };
  }, [stop]);

  function start(settings: MetronomeSettings, exercise?: number) {
    if (!native || !available) return;
    void begin(() => native.startPattern(JSON.stringify(nativeMetronomeSettings(settings, exercise))));
  }

  function startTrack(track: MetronomeTrack) {
    if (!native || !tracksAvailable) return;
    void begin(() => native.startTrack(JSON.stringify(nativeMetronomeTrack(track))), true);
  }

  async function begin(play: () => Promise<void>, track = false) {
    if (!mounted.current || pending.current || active.current) return;
    const token = ++generation.current;
    trackActive.current = track;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      await enqueue(async () => {
        if (token !== generation.current) return;
        active.current = true;
        await play();
      });
      if (token === generation.current) setPlaying(true);
    } catch {
      if (token === generation.current) {
        active.current = false;
        trackActive.current = false;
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
    if (!available || !native || !active.current || pending.current || trackActive.current) return;
    requested.current = { ...playbackSettings(settings, exercise), onBeat };
    if (updating.current) return;
    updating.current = true;
    const token = generation.current;
    void enqueue(async () => {
      while (token === generation.current && requested.current) {
        const next = requested.current;
        requested.current = undefined;
        await native.updatePattern(JSON.stringify(nativeMetronomeSettings(next, next.exercise)), next.onBeat);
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

  return { available, tracksAvailable, playing, busy, error, beat, active, pending, start, startTrack, update, stop };
}
