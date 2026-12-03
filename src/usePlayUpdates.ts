import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Platform } from 'react-native';

import { expo as app } from '../app.json';
import type { Language } from './music';
import { translations } from './translations';

const lastCheckKey = 'google-play:last-check:v1';
const hour = 60 * 60 * 1000;
const internalTestUrl = 'https://play.google.com/apps/internaltest/4701267192699094033';
const storeUrl = 'https://play.google.com/store/apps/details?id=' + app.android.package;

export function usePlayUpdates(language: Language, ready: boolean) {
  const text = translations[language];
  const [checking, setChecking] = useState(false);
  const busy = useRef(false);
  const manualRequested = useRef(false);
  const lastChecked = useRef(0);
  const showPrompt = useRef(false);

  const openStore = useCallback(async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(text.checkUpdates, text.storeError);
    }
  }, [text]);

  const check = useCallback(async (manual: boolean) => {
    if (Platform.OS !== 'android' || showPrompt.current) return;
    if (manual) manualRequested.current = true;
    if (busy.current) return;
    busy.current = true;
    try {
      if (!manual) {
        const saved = await AsyncStorage.getItem(lastCheckKey).catch(() => null);
        const elapsed = Date.now() - Math.max(Number(saved) || 0, lastChecked.current);
        if (!manualRequested.current && elapsed >= 0 && elapsed < 12 * hour) return;
      }
      setChecking(true);
      // Remember attempts even when Play is unavailable to avoid probing on every resume.
      lastChecked.current = Date.now();
      void AsyncStorage.setItem(lastCheckKey, String(lastChecked.current)).catch(() => undefined);
      const play = await import('expo-in-app-updates');
      const result = await play.checkForUpdate();
      if (!result.updateAvailable) {
        if (manualRequested.current) Alert.alert(text.checkUpdates, text.upToDate);
        return;
      }
      if (AppState.currentState !== 'active') {
        lastChecked.current = 0;
        await AsyncStorage.removeItem(lastCheckKey).catch(() => undefined);
        return;
      }

      const update = async () => {
        try {
          if (!await play.startUpdate(result.flexibleAllowed === false && result.immediateAllowed === true)) {
            await openStore(storeUrl);
          }
        } catch {
          await openStore(storeUrl);
        } finally {
          showPrompt.current = false;
        }
      };
      showPrompt.current = true;
      Alert.alert(text.updateAvailable, text.updateMessage, [
        { text: text.later, style: 'cancel', onPress: () => { showPrompt.current = false; } },
        { text: text.updateNow, onPress: () => { void update(); } },
      ], { cancelable: false });
    } catch {
      if (manualRequested.current) Alert.alert(text.checkUpdates, text.checkError);
    } finally {
      manualRequested.current = false;
      busy.current = false;
      setChecking(false);
    }
  }, [text, openStore]);

  useEffect(() => {
    if (!ready || Platform.OS !== 'android' || __DEV__) return;
    const checkWhenActive = () => {
      if (AppState.currentState === 'active') void check(false);
    };
    checkWhenActive();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check(false);
    });
    const timer = setInterval(checkWhenActive, hour);
    return () => {
      listener.remove();
      clearInterval(timer);
    };
  }, [check, ready]);

  const isBusy = useCallback(() => busy.current || showPrompt.current, []);
  return { checking, isBusy, check: () => check(true), openTest: () => openStore(internalTestUrl) };
}
