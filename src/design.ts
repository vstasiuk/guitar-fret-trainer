// Shared theme tokens. Native system typography uses SF Pro on iOS
// and the platform's default sans-serif on Android; no bundled fonts needed.
export const lightPalette = {
  background: '#F7F6F0', surface: '#FFFCF3', brand: '#153F31',
  accent: '#285641', tint: '#E3EBE0', gold: '#E9B45F',
  ink: '#193329', secondary: '#52675A', border: '#D9E2D7',
  dialRing: '#CAD8E4', dialNotch: '#3D5973',
  track: '#DEE5DC', success: '#285A41', error: '#913C30',
  onBrand: '#FFF4D9', onAccent: '#FFFFFF',
  warning: '#88511D', warningSurface: '#F3E9D7', streak: '#FBE6BD',
  switchTrack: '#79867C', switchThumb: '#FFFFFF', onError: '#FFFFFF',
} as const;

export type Palette = { [Key in keyof typeof lightPalette]: string };

export const darkPalette: Palette = {
  background: '#111B17', surface: '#1D2A24', brand: '#233D30',
  accent: '#A9CBAF', tint: '#2D4036', gold: '#E9B45F',
  ink: '#F1F3EA', secondary: '#B5C5B8', border: '#405348',
  dialRing: '#3C536A', dialNotch: '#B1C9DC',
  track: '#354A3D', success: '#9AD5AB', error: '#FFB4A5',
  onBrand: '#F1F3EA', onAccent: '#14271D',
  warning: '#F3C882', warningSurface: '#423421', streak: '#49391F',
  switchTrack: '#73877A', switchThumb: '#F1F3EA', onError: '#3C1D18',
};

export type ThemePreference = 'system' | 'light' | 'dark';
export type ThemeMode = Exclude<ThemePreference, 'system'>;

export const tunerBandColors = {
  light: { low: '#F5C52D', tuned: '#51C477', high: '#F36C61' },
  dark: { low: '#FFD34F', tuned: '#69E195', high: '#FF786A' },
} as const;

export function readThemePreference(value: unknown): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function resolveTheme(preference: ThemePreference, system: ThemeMode | null | undefined): ThemeMode {
  return preference === 'system' ? system ?? 'light' : preference;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 24, pill: 999 } as const;
export const type = {
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.8 },
  heading: { fontSize: 22, fontWeight: '600', letterSpacing: -0.3 },
  body: { fontSize: 17, fontWeight: '500' },
  caption: { fontSize: 13, fontWeight: '400' },
  button: { fontSize: 17, fontWeight: '600' },
  numbers: { fontVariant: ['tabular-nums'] as ('tabular-nums')[] },
} as const;
