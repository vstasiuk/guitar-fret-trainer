import { maxTempo, nativeMetronomeSettings, normalizeMetronome } from './metronome.ts';
import type { MetronomeSettings } from './metronome.ts';
import { presetNameMaxLength } from './metronomePresetNames.ts';

export const maxTrackBars = 2_147_483_647;

export type TrackRamp = { every: number; step: number; maxBpm: number };
export type TrackBlock = { source: string; settings: MetronomeSettings; bars: number; ramp?: TrackRamp };
export type MetronomeTrack = { id: string; name: string; loop: boolean; blocks: TrackBlock[] };

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : undefined;
}

function integer(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum;
}

export function normalizeTrack(value: unknown): MetronomeTrack | undefined {
  const track = record(value);
  if (!track || typeof track.id !== 'string' || !track.id || typeof track.name !== 'string' || !track.name.trim()
    || typeof track.loop !== 'boolean' || !Array.isArray(track.blocks) || track.blocks.length === 0) return;
  const blocks: TrackBlock[] = [];
  for (const item of track.blocks) {
    const block = record(item);
    if (!block || typeof block.source !== 'string' || !block.source.trim() || !record(block.settings)
      || !integer(block.bars, 1, maxTrackBars)) return;
    const settings = normalizeMetronome(block.settings);
    const entry: TrackBlock = { source: block.source.trim(), settings, bars: block.bars };
    if (block.ramp !== undefined) {
      const ramp = record(block.ramp);
      if (!ramp || !integer(ramp.every, 1, maxTrackBars) || !integer(ramp.step, 1, maxTempo)
        || !integer(ramp.maxBpm, settings.bpm, maxTempo)) return;
      entry.ramp = { every: ramp.every, step: ramp.step, maxBpm: ramp.maxBpm };
    }
    blocks.push(entry);
  }
  return { id: track.id, name: track.name.trim().slice(0, presetNameMaxLength), loop: track.loop, blocks };
}

export function readTracks(value: unknown): MetronomeTrack[] {
  if (!Array.isArray(value)) throw new Error('Invalid metronome tracks');
  const ids = new Set<string>();
  return value.map(item => {
    const track = normalizeTrack(item);
    if (!track || ids.has(track.id)) throw new Error('Invalid metronome track');
    ids.add(track.id);
    return track;
  });
}

export function nativeMetronomeTrack(track: MetronomeTrack) {
  return {
    loop: track.loop,
    blocks: track.blocks.map(({ settings, bars, ramp }) => ({ rhythm: nativeMetronomeSettings(settings), bars, ramp })),
  };
}
