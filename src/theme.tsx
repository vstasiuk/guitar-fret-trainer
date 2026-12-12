import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkPalette, lightPalette, readThemePreference, resolveTheme } from './design';
import type { Palette, ThemeMode, ThemePreference } from './design';

const themeKey = 'appearance.v1';

type Theme = {
  mode: ThemeMode;
  palette: Palette;
  preference: ThemePreference;
  ready: boolean;
  storageError: boolean;
  changePreference: (value: ThemePreference) => void;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(themeKey).then(value => {
      if (active) setPreference(readThemePreference(value));
    }).catch(() => {
      if (active) setStorageError(true);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (ready && (Platform.OS === 'ios' || Platform.OS === 'android')) {
      Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
    }
  }, [preference, ready]);

  function changePreference(value: ThemePreference) {
    if (!ready) return;
    setPreference(value);
    writes.current = writes.current.then(() => AsyncStorage.setItem(themeKey, value))
      .then(() => setStorageError(false))
      .catch(() => setStorageError(true));
  }

  const mode = resolveTheme(preference, system);
  return <ThemeContext.Provider value={{ mode, preference, ready, storageError, changePreference,
    palette: mode === 'dark' ? darkPalette : lightPalette }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('ThemeProvider is required');
  return theme;
}

export function themedStyles<Styles>(create: (palette: Palette) => Styles) {
  const light = create(lightPalette);
  const dark = create(darkPalette);
  return function useThemedStyles() {
    return useTheme().mode === 'dark' ? dark : light;
  };
}
