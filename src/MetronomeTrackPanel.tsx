import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { maxTempo, minTempo } from './metronome';
import type { MetronomeSettings } from './metronome';
import { loadPresets } from './MetronomePresets';
import type { Preset } from './MetronomePresets';
import { presetNameMaxLength } from './metronomePresetNames';
import { metronomeTranslations } from './metronomeTranslations';
import { metronomeTrackTranslations } from './metronomeTrackTranslations';
import { normalizeTrack, readTracks } from './metronomeTracks';
import type { MetronomeTrack, TrackBlock } from './metronomeTracks';
import type { Language } from './music';
import { progressKeys } from './progressStorageKeys';
import { queueProgressOperation, waitForProgressWrites } from './progressStorageQueue';
import { ThemedSwitch } from './settingsUI';
import { themedStyles, useTheme } from './theme';

type DraftBlock = Omit<TrackBlock, 'bars' | 'ramp'> & {
  key: string;
  bpm: string;
  bars: string;
  ramp?: { every: string; step: string; maxBpm: string };
};
type DraftTrack = Omit<MetronomeTrack, 'blocks'> & { blocks: DraftBlock[] };

function toDraft(block: TrackBlock, key: string): DraftBlock {
  return {
    ...block, key, bpm: String(block.settings.bpm), bars: String(block.bars),
    ramp: block.ramp && { every: String(block.ramp.every), step: String(block.ramp.step), maxBpm: String(block.ramp.maxBpm) },
  };
}

function fromDraft(draft: DraftTrack) {
  const blocks = draft.blocks.map(({ source, settings, bpm, bars, ramp }) => ({
    source, settings: { ...settings, bpm: Number(bpm) }, bars: Number(bars),
    ramp: ramp && { every: Number(ramp.every), step: Number(ramp.step), maxBpm: Number(ramp.maxBpm) },
  }));
  if (blocks.some(({ settings }) => !Number.isInteger(settings.bpm) || settings.bpm < minTempo || settings.bpm > maxTempo)) return;
  return normalizeTrack({ ...draft, blocks });
}

async function fetchTracks() {
  const raw = await AsyncStorage.getItem(progressKeys.tracks);
  return readTracks(raw === null ? [] : JSON.parse(raw));
}

function Action({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, (pressed || disabled) && styles.dim]}>
    <Text style={styles.actionText}>{label}</Text>
  </Pressable>;
}

function NumberField({ label, value, onChange, maxLength }: {
  label: string; value: string; onChange: (value: string) => void; maxLength: number;
}) {
  const styles = useStyles();
  const { mode } = useTheme();
  return <View style={styles.field}>
    <Text style={styles.detail}>{label}</Text>
    <TextInput accessibilityLabel={label} style={styles.input} keyboardAppearance={mode}
      inputMode="numeric" maxLength={maxLength} selectTextOnFocus value={value}
      onChangeText={value => onChange(value.replace(/[^0-9]/g, ''))} />
  </View>;
}

export function MetronomeTrackPanel({ language, settings, visible, available, canPlay, canStop, activeTrack, position, onPlay, onStop }: {
  language: Language;
  settings: MetronomeSettings;
  visible: boolean;
  available: boolean;
  canPlay: boolean;
  canStop: boolean;
  activeTrack?: MetronomeTrack;
  position?: { block: number; bar: number; bpm: number };
  onPlay: (track: MetronomeTrack) => void;
  onStop: () => void;
}) {
  const styles = useStyles();
  const { mode } = useTheme();
  const t = metronomeTrackTranslations[language];
  const transport = metronomeTranslations[language];
  const [tracks, setTracks] = useState<MetronomeTrack[]>();
  const [presets, setPresets] = useState<Preset[]>();
  const [loadError, setLoadError] = useState(false);
  const [presetError, setPresetError] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  const [writing, setWriting] = useState(false);
  const writeInProgress = useRef(false);
  const blockCounter = useRef(0);
  const [draft, setDraft] = useState<DraftTrack>();
  const [choosing, setChoosing] = useState<string>();

  useEffect(() => {
    if (!visible) return;
    let mounted = true;
    setLoadError(false);
    setPresetError(false);
    void waitForProgressWrites().then(fetchTracks).then(rows => {
      if (mounted) setTracks(rows);
    }).catch(() => { if (mounted) setLoadError(true); });
    void loadPresets().then(rows => {
      if (mounted) setPresets(rows);
    }).catch(() => { if (mounted) setPresetError(true); });
    return () => { mounted = false; };
  }, [loadVersion, visible]);

  async function write(change: (saved: MetronomeTrack[]) => MetronomeTrack[]) {
    if (writeInProgress.current) return;
    writeInProgress.current = true;
    setWriting(true);
    try {
      const updated = await queueProgressOperation(async () => {
        const rows = change(await fetchTracks());
        await AsyncStorage.setItem(progressKeys.tracks, JSON.stringify(rows));
        return rows;
      });
      setTracks(updated);
      setDraft(undefined);
      setChoosing(undefined);
    } catch {
      Alert.alert(t.error);
    } finally {
      writeInProgress.current = false;
      setWriting(false);
    }
  }

  function newBlock() {
    return toDraft({ source: t.current, settings, bars: 4 }, String(++blockCounter.current));
  }

  function edit(track?: MetronomeTrack) {
    setChoosing(undefined);
    setDraft(track
      ? { ...track, blocks: track.blocks.map(block => toDraft(block, String(++blockCounter.current))) }
      : { id: Date.now() + '-' + Math.random().toString(36).slice(2), name: '', loop: false, blocks: [newBlock()] });
  }

  function changeBlock(key: string, update: (block: DraftBlock) => DraftBlock) {
    setDraft(value => value && { ...value, blocks: value.blocks.map(block => block.key === key ? update(block) : block) });
  }

  function move(index: number, direction: number) {
    setDraft(value => {
      if (!value) return;
      const blocks = value.blocks.slice();
      const other = index + direction;
      if (other < 0 || other >= blocks.length) return value;
      [blocks[index], blocks[other]] = [blocks[other], blocks[index]];
      return { ...value, blocks };
    });
  }

  function selectPreset(key: string, source: string, next: MetronomeSettings) {
    changeBlock(key, block => ({
      ...block, source, settings: next, bpm: String(next.bpm),
      ramp: block.ramp && { ...block.ramp, maxBpm: String(Math.max(next.bpm, Number(block.ramp.maxBpm))) },
    }));
    setChoosing(undefined);
  }

  const normalized = draft && fromDraft(draft);
  const activeBlock = activeTrack?.blocks[position?.block ?? 0];
  const label = activeBlock && position && activeTrack
    ? `${t.block} ${position.block + 1}/${activeTrack.blocks.length} · ${t.bars} ${position.bar + 1}/${activeBlock.bars} · ${position.bpm} BPM`
    : undefined;

  return <View style={styles.section}>
    {!available && <Text style={styles.detail}>{transport.unavailable}</Text>}
    {canStop && <View style={styles.card}>
      {activeTrack && <Text style={styles.label}>{activeTrack.name}</Text>}
      {label && <Text style={styles.detail}>{label}</Text>}
      <Action label={transport.stop} onPress={onStop} />
    </View>}
    {(loadError || presetError) && <View style={styles.section}>
      {loadError && <Text style={styles.error}>{t.error}</Text>}
      {presetError && <Text style={styles.error}>{t.presetError}</Text>}
      <Action label={t.retry} onPress={() => {
        setLoadError(false);
        setPresetError(false);
        setLoadVersion(value => value + 1);
      }} />
    </View>}
    {!draft && <>
      <Action label={t.newTrack} disabled={!tracks || writing} onPress={() => edit()} />
      {tracks?.map(track => <View key={track.id} style={styles.card}>
        <Text style={styles.label}>{track.name}</Text>
        <Text style={styles.detail}>{t.bars} {track.blocks.reduce((total, block) => total + block.bars, 0)}
          {track.loop ? ` · ${t.loop}` : ''}</Text>
        <View style={styles.row}>
          <Action label={transport.start} disabled={!canPlay} onPress={() => onPlay(track)} />
          <Action label={t.edit} disabled={writing} onPress={() => edit(track)} />
          <Action label={t.remove} disabled={writing} onPress={() => Alert.alert(t.remove, track.name, [
            { text: t.cancel, style: 'cancel' },
            { text: t.remove, style: 'destructive', onPress: () => void write(rows => rows.filter(row => row.id !== track.id)) },
          ])} />
        </View>
      </View>)}
    </>}
    {draft && <>
      <Text style={styles.label}>{t.name}</Text>
      <TextInput accessibilityLabel={t.name} value={draft.name} maxLength={presetNameMaxLength} keyboardAppearance={mode}
        style={styles.input} onChangeText={name => setDraft(value => value && { ...value, name })} />
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>{t.loop}</Text>
        <ThemedSwitch accessibilityLabel={t.loop} value={draft.loop}
          onValueChange={loop => setDraft(value => value && { ...value, loop })} />
      </View>
      {draft.blocks.map((block, index) => {
        const ramp = block.ramp;
        const updateRamp = (field: keyof NonNullable<DraftBlock['ramp']>, text: string) =>
          changeBlock(block.key, current => current.ramp ? { ...current, ramp: { ...current.ramp, [field]: text } } : current);
        return <View key={block.key} style={styles.card}>
          <Text style={styles.label}>{t.block} {index + 1}</Text>
          <Text style={styles.detail}>{block.source} · {block.settings.meter}</Text>
          <Action label={t.replace} onPress={() => setChoosing(choosing === block.key ? undefined : block.key)} />
          {choosing === block.key && <View style={styles.section}>
            <Text style={styles.label}>{t.source}</Text>
            <Action label={t.current} onPress={() => selectPreset(block.key, t.current, settings)} />
            {presets?.map(preset => <Action key={preset.id} label={`${preset.name} · ${preset.settings.bpm} BPM · ${preset.settings.meter}`}
              onPress={() => selectPreset(block.key, preset.name, preset.settings)} />)}
          </View>}
          <View style={styles.row}>
            <NumberField label={t.bars} value={block.bars} maxLength={10}
              onChange={bars => changeBlock(block.key, current => ({ ...current, bars }))} />
            <NumberField label={t.bpm} value={block.bpm} maxLength={3}
              onChange={bpm => changeBlock(block.key, current => ({ ...current, bpm }))} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>{t.ramp}</Text>
            <ThemedSwitch accessibilityLabel={t.ramp} value={!!ramp} onValueChange={enabled => changeBlock(block.key, current => ({
              ...current, ramp: enabled ? { every: '4', step: '8', maxBpm: String(Math.min(maxTempo, (Number(current.bpm) || current.settings.bpm) + 40)) } : undefined,
            }))} />
          </View>
          {ramp && <View style={styles.row}>
            <NumberField label={t.every} value={ramp.every} maxLength={10} onChange={text => updateRamp('every', text)} />
            <NumberField label={t.step} value={ramp.step} maxLength={3} onChange={text => updateRamp('step', text)} />
            <NumberField label={t.max} value={ramp.maxBpm} maxLength={3} onChange={text => updateRamp('maxBpm', text)} />
          </View>}
          <View style={styles.row}>
            <Action label={t.up} disabled={index === 0} onPress={() => move(index, -1)} />
            <Action label={t.down} disabled={index === draft.blocks.length - 1} onPress={() => move(index, 1)} />
            <Action label={t.remove} disabled={draft.blocks.length < 2} onPress={() => {
              setDraft(value => value && { ...value, blocks: value.blocks.filter(row => row.key !== block.key) });
            }} />
          </View>
        </View>;
      })}
      <Action label={t.addBlock} onPress={() => {
        const block = newBlock();
        setDraft(value => value && { ...value, blocks: [...value.blocks, block] });
        setChoosing(block.key);
      }} />
      {!!draft.name.trim() && !normalized && <Text style={styles.error}>{t.invalid}</Text>}
      <View style={styles.row}>
        <Action label={t.cancel} disabled={writing} onPress={() => { setDraft(undefined); setChoosing(undefined); }} />
        <Action label={t.save} disabled={!normalized || writing} onPress={() => {
          if (normalized) void write(rows => rows.some(row => row.id === normalized.id)
            ? rows.map(row => row.id === normalized.id ? normalized : row) : [...rows, normalized]);
        }} />
      </View>
    </>}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  section: { gap: 10 },
  card: { gap: 8, padding: 12, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  switchLabel: { color: palette.ink, fontSize: 15, flex: 1 },
  field: { flexGrow: 1, flexBasis: 90, gap: 4 },
  action: { minHeight: 44, minWidth: 44, flexGrow: 1, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
    backgroundColor: palette.tint, justifyContent: 'center', alignItems: 'center' },
  actionText: { color: palette.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  input: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: palette.tint,
    color: palette.ink, fontSize: 16 },
  label: { color: palette.ink, fontSize: 16, fontWeight: '700' },
  detail: { color: palette.secondary, fontSize: 14 },
  error: { color: palette.error, fontSize: 14 },
  dim: { opacity: 0.55 },
}));
