import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Platform } from 'react-native';

import { appBundleId, appStoreId, appStoreUrl, playStoreUrl } from './storeLinks';
import { checkAppStoreUpdate } from './appStoreUpdates';
import { getLocales } from 'expo-localization';
import { version } from '../package.json';
import type { Language } from './music';
import { translations } from './translations';

const isIOS = Platform.OS === 'ios';
const supported = isIOS || Platform.OS === 'android';
const lastCheckKey = isIOS ? 'app-store:last-check:v1' : 'google-play:last-check:v1';
const storeUrl = isIOS ? appStoreUrl : playStoreUrl;
const storeText = (message: string) => isIOS ? message.replaceAll('Google Play', 'App Store') : message;
const hour = 60 * 60 * 1000;

export function useStoreUpdates(language: Language, ready: boolean) {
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
      Alert.alert(text.checkUpdates, storeText(text.storeError));
    }
  }, [text]);

  const check = useCallback(async (manual: boolean) => {
    if (!supported || showPrompt.current) return;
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
      let startUpdate: () => Promise<boolean>;
      let updateAvailable: boolean;
      if (isIOS) {
        const status = await checkAppStoreUpdate(version, appStoreId, appBundleId, getLocales()[0]?.regionCode ?? null);
        if (status === 'unpublished') {
          if (manualRequested.current && AppState.currentState === 'active')
            Alert.alert(text.checkUpdates, text.storeUnavailable);
          return;
        }
        updateAvailable = status === 'available';
        startUpdate = async () => false;
      } else {
        const play = await import('expo-in-app-updates');
        const result = await play.checkForUpdate();
        updateAvailable = result.updateAvailable;
        startUpdate = () => play.startUpdate(result.flexibleAllowed === false && result.immediateAllowed === true);
      }
      if (!updateAvailable) {
        if (manualRequested.current && AppState.currentState === 'active') Alert.alert(text.checkUpdates, storeText(text.upToDate));
        return;
      }
      if (AppState.currentState !== 'active') {
        lastChecked.current = 0;
        await AsyncStorage.removeItem(lastCheckKey).catch(() => undefined);
        return;
      }

      const update = async () => {
        try {
          if (!await startUpdate()) {
            await openStore(storeUrl);
          }
        } catch {
          await openStore(storeUrl);
        } finally {
          showPrompt.current = false;
        }
      };
      showPrompt.current = true;
      Alert.alert(text.updateAvailable, storeText(text.updateMessage), [
        { text: text.later, style: 'cancel', onPress: () => { showPrompt.current = false; } },
        { text: text.updateNow, onPress: () => { void update(); } },
      ], { cancelable: false });
    } catch {
      if (manualRequested.current && AppState.currentState === 'active') Alert.alert(text.checkUpdates, storeText(text.checkError));
    } finally {
      manualRequested.current = false;
      busy.current = false;
      setChecking(false);
    }
  }, [text, openStore]);

  useEffect(() => {
    if (!ready || !supported || __DEV__) return;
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
  return { checking, isBusy, check: () => check(true) };
}
