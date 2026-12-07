// Shared light-theme tokens. Native system typography uses SF Pro on iOS
// and the platform's default sans-serif on Android; no bundled fonts needed.
export const palette = {
  background: '#F7F6F0', surface: '#FFFFFF', settingsSurface: '#FFFCF3', brand: '#153F31',
  accent: '#285641', tint: '#E3EBE0', gold: '#E9B45F',
  ink: '#193329', secondary: '#52675A', border: '#D9E2D7',
  track: '#DEE5DC', success: '#285A41', error: '#913C30',
  onBrand: '#FFF4D9', onAccent: '#FFFFFF',
} as const;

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
