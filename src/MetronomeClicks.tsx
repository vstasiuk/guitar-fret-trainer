import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { allSubdivisionClicks, beatSound, beatSounds, beatsInBar, withBeatSound } from './metronome';
import type { MetronomeSettings } from './metronome';
import type { Language } from './music';
import { SettingsChevron } from './settingsUI';
import { themedStyles } from './theme';

const copy = {
  uk: ['Налаштувати клацання', 'Звук долі', 'Клацання між долями', 'Тихе', 'Звичайне', 'Сильне', 'Пауза'],
  en: ['Customize clicks', 'Beat sound', 'Clicks between beats', 'Soft', 'Normal', 'Strong', 'Mute'],
  de: ['Klicks anpassen', 'Schlagklang', 'Klicks zwischen Schlägen', 'Leise', 'Normal', 'Betont', 'Stumm'],
  fr: ['Personnaliser les clics', 'Son du temps', 'Clics entre les temps', 'Doux', 'Normal', 'Accentué', 'Silence'],
  es: ['Personalizar clics', 'Sonido del pulso', 'Clics entre pulsos', 'Suave', 'Normal', 'Fuerte', 'Silencio'],
} satisfies Record<Language, string[]>;

export function MetronomeClicks({ language, settings, disabled, onChange }: {
  language: Language;
  settings: MetronomeSettings;
  disabled: boolean;
  onChange: (patch: Partial<MetronomeSettings>) => void;
}) {
  const styles = useStyles();
  const [expanded, setExpanded] = useState(false);
  const [selectedBeat, setSelectedBeat] = useState(0);
  const [title, beatLabel, subdivisionsLabel, ...sounds] = copy[language];
  const count = beatsInBar(settings.meter);
  const beat = Math.min(selectedBeat, count - 1);
  const mask = settings.subdivisionMask ?? allSubdivisionClicks;
  const subdivisions = settings.subdivision === 4 ? language === 'uk' ? ['е', 'і', 'а'] : ['e', '&', 'a']
    : Array.from({ length: settings.subdivision - 1 }, (_, index) => String(index + 2));
  const labelForBeat = (index: number) => settings.meter === '6/8' ? index * 3 + 1 : index + 1;

  function choice(label: string, selected: boolean, onPress: () => void, accessibilityLabel = label) {
    return <Pressable key={label} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
      style={[styles.choice, selected && styles.selected, disabled && styles.disabled]}>
      <Text style={[styles.text, selected && styles.selectedText]}>{label}</Text>
    </Pressable>;
  }

  return <View style={styles.section}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.header}>
      <Text style={styles.label}>{title}</Text>
      <SettingsChevron expanded={expanded} />
    </Pressable>
    {expanded && <>
      <Text style={styles.label}>{beatLabel}</Text>
      <View style={styles.row}>{Array.from({ length: count }, (_, index) =>
        choice(String(labelForBeat(index)), beat === index, () => setSelectedBeat(index),
          `${beatLabel} ${labelForBeat(index)} · ${sounds[beatSounds.indexOf(beatSound(settings, index))]}`))}</View>
      <View style={styles.row}>{beatSounds.map((sound, index) =>
        choice(sounds[index], beatSound(settings, beat) === sound, () => onChange(withBeatSound(settings, beat, sound))))}</View>
      {subdivisions.length > 0 && <>
        <Text style={styles.label}>{subdivisionsLabel}</Text>
        <View style={styles.row}>{subdivisions.map((label, index) => {
          const bit = 1 << (index + 1);
          return choice(label, (mask & bit) !== 0, () => onChange({ subdivisionMask: mask ^ bit }));
        })}</View>
      </>}
    </>}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  section: { gap: 8 },
  header: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { minHeight: 44, minWidth: 44, flexGrow: 1, paddingHorizontal: 10, paddingVertical: 6,
    justifyContent: 'center', alignItems: 'center', backgroundColor: palette.tint, borderRadius: 10 },
  label: { color: palette.ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  text: { color: palette.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  selected: { backgroundColor: palette.accent },
  selectedText: { color: palette.onAccent },
  disabled: { opacity: 0.6 },
}));
