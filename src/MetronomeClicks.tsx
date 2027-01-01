import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { allSubdivisionClicks, beatSound, beatSounds, beatsInBar, withBeatSound } from './metronome';
import type { BeatSound, MetronomeSettings } from './metronome';
import type { Language } from './music';
import { themedStyles } from './theme';

const copy = {
  uk: ['Налаштувати клацання', 'Доля', 'Клацання між долями', 'Тихе', 'Звичайне', 'Акцент', 'Пауза'],
  en: ['Customize click', 'Beat', 'Clicks between beats', 'Soft', 'Normal', 'Accent', 'Mute'],
  de: ['Klick anpassen', 'Schlag', 'Klicks zwischen Schlägen', 'Leise', 'Normal', 'Betont', 'Stumm'],
  fr: ['Personnaliser le clic', 'Temps', 'Clics entre les temps', 'Doux', 'Normal', 'Accentué', 'Silence'],
  es: ['Personalizar clic', 'Pulso', 'Clics entre pulsos', 'Suave', 'Normal', 'Acento', 'Silencio'],
} satisfies Record<Language, string[]>;

const soundSymbols: Record<BeatSound, string> = { soft: '◦', normal: '•', strong: '›', mute: '−' };

type ClickProps = {
  language: Language;
  settings: MetronomeSettings;
  disabled: boolean;
  onChange: (patch: Partial<MetronomeSettings>) => void;
};

export function MetronomeClicks({ language, settings, disabled, onChange, position }: ClickProps & {
  position?: { beat: number; subdivision: number; sound: number };
}) {
  const styles = useStyles();
  const [selectedBeat, setSelectedBeat] = useState<number>();
  const [editHint, beatLabel, , ...sounds] = copy[language];
  const mask = settings.subdivisionMask ?? allSubdivisionClicks;

  return <View style={styles.section}>
    <View style={styles.beatRow}>
      {Array.from({ length: beatsInBar(settings.meter) }, (_, index) => {
        const sound = beatSound(settings, index);
        const number = settings.meter === '6/8' ? index * 3 + 1 : index + 1;
        const expanded = selectedBeat === index;
        const current = position?.beat === index;
        const accented = current && position.subdivision === 0 && position.sound === beatSounds.indexOf('strong');

        return <Pressable key={index} accessibilityRole="button" accessibilityHint={editHint}
          accessibilityLabel={`${beatLabel} ${number}, ${sounds[beatSounds.indexOf(sound)]}`}
          accessibilityState={{ expanded, disabled }} disabled={disabled}
          onPress={() => setSelectedBeat(expanded ? undefined : index)}
          style={({ pressed }) => [styles.beat, pressed && styles.pressed]}>
          <View style={[styles.beatTile, current && styles.current, accented && styles.accented, expanded && styles.openBeat]}>
            <Text style={[styles.text, current && styles.selectedText, accented && styles.accentedText]}>{number}</Text>
            <Text style={[styles.symbol, current && styles.selectedText, accented && styles.accentedText]}>
              {soundSymbols[sound]}
            </Text>
          </View>
          {settings.subdivision > 1 && <View style={styles.dots}>
            {Array.from({ length: settings.subdivision }, (_, part) =>
              <View key={part} style={[styles.dot,
                (part === 0 ? sound === 'mute' : (mask & (1 << part)) === 0) && styles.mutedDot,
                current && position.subdivision === part && styles.currentDot,
              ]} />)}
          </View>}
        </Pressable>;
      })}
    </View>
    {selectedBeat !== undefined && <View style={styles.choices}>
      {beatSounds.map((sound, index) => {
        const selected = beatSound(settings, selectedBeat) === sound;
        return <Pressable key={sound} accessibilityRole="button" accessibilityLabel={sounds[index]}
          accessibilityState={{ selected, disabled }} disabled={disabled}
          onPress={() => {
            onChange(withBeatSound(settings, selectedBeat, sound));
            setSelectedBeat(undefined);
          }}
          style={({ pressed }) => [styles.choice, selected && styles.current, pressed && styles.pressed]}>
          <Text style={[styles.text, selected && styles.selectedText]}>{sounds[index]}</Text>
        </Pressable>;
      })}
    </View>}
  </View>;
}

export function MetronomeSubdivisionClicks({ language, settings, disabled, onChange }: ClickProps) {
  const styles = useStyles();
  if (settings.subdivision === 1) return null;
  const label = copy[language][2];
  const mask = settings.subdivisionMask ?? allSubdivisionClicks;
  const subdivisions = settings.subdivision === 4 ? language === 'uk' ? ['е', 'і', 'а'] : ['e', '&', 'a']
    : Array.from({ length: settings.subdivision - 1 }, (_, index) => String(index + 2));

  return <View style={styles.subdivisions}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.choices}>
      {subdivisions.map((name, index) => {
        const bit = 1 << (index + 1);
        const selected = (mask & bit) !== 0;
        return <Pressable key={name} accessibilityRole="checkbox" accessibilityLabel={`${label}, ${name}`}
          accessibilityState={{ checked: selected, disabled }} disabled={disabled}
          onPress={() => onChange({ subdivisionMask: mask ^ bit })}
          style={({ pressed }) => [styles.choice, selected && styles.current, pressed && styles.pressed]}>
          <Text style={[styles.text, selected && styles.selectedText]}>{name}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  section: { gap: 6 },
  beatRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 4 },
  beat: { minWidth: 44, minHeight: 44, alignItems: 'center', gap: 4 },
  beatTile: { minWidth: 42, minHeight: 44, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 10,
    borderWidth: 2, borderColor: 'transparent', backgroundColor: palette.tint,
    alignItems: 'center', justifyContent: 'center' },
  current: { backgroundColor: palette.accent },
  accented: { backgroundColor: palette.gold },
  openBeat: { borderColor: palette.ink },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: palette.secondary },
  mutedDot: { opacity: 0.3 },
  currentDot: { backgroundColor: palette.warning, opacity: 1, transform: [{ scale: 1.3 }] },
  subdivisions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  choice: { minHeight: 44, minWidth: 44, flexGrow: 1, paddingHorizontal: 8, paddingVertical: 4,
    justifyContent: 'center', alignItems: 'center', backgroundColor: palette.tint, borderRadius: 8 },
  label: { color: palette.secondary, fontSize: 14, flexShrink: 1 },
  text: { color: palette.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  symbol: { color: palette.secondary, fontSize: 13, fontWeight: '800' },
  selectedText: { color: palette.onAccent },
  accentedText: { color: '#14271D' },
  pressed: { opacity: 0.75 },
}));
