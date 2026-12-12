import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ReactNode } from 'react';
import { normalizeMetronome } from './metronome';
import type { MetronomeSettings } from './metronome';
import { metronomePresetTranslations } from './metronomePresetTranslations';
import { disambiguatePresetNames, presetNameMaxLength, presetNameTaken, suggestedPresetName } from './metronomePresetNames';
import type { Language } from './music';
import { radius, space } from './design';
import { themedStyles, useTheme } from './theme';
import { SettingsChevron } from './settingsUI';
import { progressKeys } from './progressStorageKeys';
import { queueProgressOperation, waitForProgressWrites } from './progressStorageQueue';

type Preset = { id: string; name: string; settings: MetronomeSettings };
const storageKey = progressKeys.rhythms;

async function loadPresets(): Promise<Preset[]> {
  await waitForProgressWrites();
  const raw = await AsyncStorage.getItem(storageKey);
  const rows: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error('Invalid metronome presets');
  return disambiguatePresetNames(rows.flatMap((row: Partial<Preset> | null) =>
    typeof row?.id === 'string' && typeof row.name === 'string' && row.name.trim()
      ? [{ id: row.id, name: row.name.trim(), settings: normalizeMetronome(row.settings) }]
      : []));
}

function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const styles = useStyles();
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, (pressed || disabled) && styles.dim]}>
    <Text style={styles.label}>{label}</Text>
  </Pressable>;
}

export function MetronomePresets({ language, settings, canSave, canPlay, onPlay, transport }: {
  language: Language;
  settings: MetronomeSettings;
  canSave: boolean;
  canPlay: boolean;
  onPlay: (next: MetronomeSettings) => void;
  transport: ReactNode;
}) {
  const styles = useStyles();
  const { mode } = useTheme();
  const t = metronomePresetTranslations[language];
  const [presets, setPresets] = useState<Preset[]>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  const [writing, setWriting] = useState(false);
  const writeInProgress = useRef(false);
  const [expanded, setExpanded] = useState(true);
  const [editor, setEditor] = useState<{ preset: Preset; isNew: boolean }>();

  useEffect(() => {
    let mounted = true;
    void loadPresets().then(rows => { if (mounted) setPresets(rows); }).catch(() => {
      if (mounted) setLoadFailed(true);
    });
    return () => { mounted = false; };
  }, [loadVersion]);

  async function write(next: Preset[]) {
    if (writeInProgress.current) return;
    writeInProgress.current = true;
    setWriting(true);
    try {
      await queueProgressOperation(() => AsyncStorage.setItem(storageKey, JSON.stringify(next)));
      setPresets(next);
      setEditor(undefined);
      setExpanded(true);
    } catch {
      Alert.alert(t.error);
    } finally {
      writeInProgress.current = false;
      setWriting(false);
    }
  }

  function manage(preset: Preset) {
    Alert.alert(t.edit, preset.name, [
      { text: t.cancel, style: 'cancel' },
      { text: t.rename, onPress: () => setEditor({ preset, isNew: false }) },
      { text: t.remove, style: 'destructive', onPress: () => {
        Alert.alert(t.remove, preset.name, [
          { text: t.cancel, style: 'cancel' },
          { text: t.remove, style: 'destructive', onPress: () => {
            if (presets) void write(presets.filter(item => item.id !== preset.id));
          } },
        ]);
      } },
    ]);
  }

  const name = editor?.preset.name.trim() ?? '';
  const duplicate = !!(name && presets && presetNameTaken(name, presets, editor?.preset.id));
  function save() {
    if (!editor || !presets || !name || duplicate) return;
    const item = { ...editor.preset, name };
    void write(editor.isNew ? [...presets, item] : presets.map(row => row.id === item.id ? item : row));
  }

  return <>
    <View style={styles.row}>
      <View style={styles.transport}>{transport}</View>
      <Action label={t.save} disabled={!canSave || !presets || writing || !!editor} onPress={() => {
        if (!presets) return;
        const id = Date.now() + '-' + Math.random().toString(36).slice(2);
        setEditor({ preset: { id, name: suggestedPresetName(settings, presets), settings }, isNew: true });
      }} />
    </View>
    {loadFailed && <View style={styles.section}>
      <Text accessibilityLiveRegion="polite" style={styles.detail}>{t.error}</Text>
      <Action label={t.retry} onPress={() => { setLoadFailed(false); setLoadVersion(count => count + 1); }} />
    </View>}
    {editor && <View style={styles.section}>
      <Text style={styles.label}>{t.name}</Text>
      <TextInput accessibilityLabel={t.name} autoFocus selectTextOnFocus maxLength={presetNameMaxLength}
        keyboardAppearance={mode} style={styles.input} value={editor.preset.name}
        editable={!writing} returnKeyType="done" onSubmitEditing={save}
        onChangeText={value => setEditor(current => current && { ...current, preset: { ...current.preset, name: value } })} />
      {duplicate && <Text accessibilityLiveRegion="polite" style={styles.error}>{t.duplicate}</Text>}
      <View style={styles.row}>
        <Action label={t.cancel} disabled={writing} onPress={() => setEditor(undefined)} />
        <Action label={t.save} disabled={writing || !name || duplicate} onPress={save} />
      </View>
    </View>}
    {!!presets?.length && <View style={styles.section}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} style={styles.header}
        onPress={() => setExpanded(value => !value)}>
        <Text style={styles.label}>{t.title}</Text>
        <SettingsChevron expanded={expanded} />
      </Pressable>
      {expanded && presets.map(preset => <View key={preset.id} style={styles.row}>
        <Pressable accessibilityRole="button" disabled={!canPlay} accessibilityHint={t.start}
          style={({ pressed }) => [styles.preset, (pressed || !canPlay) && styles.dim]}
          onPress={() => onPlay(preset.settings)}>
          <Text style={styles.label}>{preset.name}</Text>
          <Text style={styles.detail}>{preset.settings.bpm} BPM · {preset.settings.meter}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t.edit} · ${preset.name}`}
          disabled={writing || !!editor} onPress={() => manage(preset)} style={styles.action}>
          <Text style={styles.label}>⋯</Text>
        </Pressable>
      </View>)}
    </View>}
  </>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  transport: { flex: 1 },
  section: { gap: space.sm },
  header: { minHeight: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  action: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.md,
    borderRadius: radius.md, backgroundColor: palette.tint },
  preset: { flex: 1, minHeight: 50, justifyContent: 'center', padding: space.sm,
    borderRadius: radius.md, backgroundColor: palette.tint },
  input: { minHeight: 48, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: palette.tint,
    color: palette.ink, fontSize: 16 },
  label: { color: palette.ink, fontSize: 16, fontWeight: '700' },
  detail: { color: palette.secondary, fontSize: 14 },
  error: { color: palette.error, fontSize: 14 },
  dim: { opacity: 0.55 },
}));
