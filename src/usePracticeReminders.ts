import { useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Settings } from './music';
import { defaults, parsePreferences, type ReminderPreferences } from './reminderPlan';
import { getReminderDiagnostics, listenForReminderResponses, reconcileReminders, reminderPermission, remindersSupported, sendTestReminder, type ReminderDiagnostics } from './nativeReminders';
import { loadPractice } from './practiceStorage';
import { getReminderStatus } from './reminderStatus';
import { reminderText } from './reminderTranslations';

const key = 'practice-reminders.v1';
const developerKey = 'developer-mode.v1';

export function usePracticeReminders(language: Settings['language'], ready: boolean, revision: number, onOpen: () => void) {
  const [preferences, setPreferences] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [diagnostics, setDiagnostics] = useState<ReminderDiagnostics>();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [developer, setDeveloper] = useState(false);
  const taps = useRef({ count: 0, last: 0 });
  const locked = useRef(false);
  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  const supported = remindersSupported();

  useEffect(() => {
    let active = true;
    AsyncStorage.multiGet([key, developerKey]).then(rows => {
      if (!active) return;
      setPreferences(parsePreferences(rows[0][1]));
      setDeveloper(rows[1][1] === 'true');
      setLoaded(true);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') setRefresh(n => n + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!supported) return;
    let active = true;
    let cleanup: (() => void) | undefined;
    void listenForReminderResponses(() => { if (active) openRef.current(); })
      .then(remove => { if (active) cleanup = remove; else remove(); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; cleanup?.(); };
  }, [supported]);

  useEffect(() => {
    if (!supported || !loaded || !ready) return;
    let active = true;
    void (async () => {
      try {
        const history = (preferences.streakEnabled || (preferences.enabled && preferences.skipActiveDay)) ? await loadPractice() : [];
        if (!active) return;
        await reconcileReminders(preferences, history.map(entry => entry.day), language);
        const result = await getReminderDiagnostics(language);
        if (active) { setDiagnostics(result); setError(false); }
      } catch {
        if (active) setError(true);
      }
    })();
    return () => { active = false; };
  }, [supported, loaded, ready, preferences, language, revision, refresh]);

  async function save(next: ReminderPreferences, request = false) {
    if (!loaded || locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await AsyncStorage.setItem(key, JSON.stringify(next));
      setPreferences(next);
      if (request && supported) await reminderPermission(language, true);
    } catch {
      setError(true);
    } finally {
      locked.current = false;
      setBusy(false);
      setRefresh(n => n + 1);
    }
  }

  async function changeDeveloper(next: boolean) {
    try {
      await AsyncStorage.setItem(developerKey, String(next));
      setDeveloper(next);
      if (next) Alert.alert(reminderText[language].developerEnabled);
    } catch { setError(true); }
  }

  function tapTitle() {
    if (!loaded) return;
    const now = Date.now();
    taps.current.count = now - taps.current.last > 1500 ? 1 : taps.current.count + 1;
    taps.current.last = now;
    if (taps.current.count >= 7 && !developer) {
      taps.current.count = 0;
      void changeDeveloper(true);
    }
  }

  return {
    preferences, loaded, supported, busy, developer, diagnostics,
    status: getReminderStatus(preferences.enabled, diagnostics, error),
    save, changeDeveloper, tapTitle, refreshDiagnostics: () => setRefresh(n => n + 1),
    test: async () => {
      try { return await sendTestReminder(language); }
      finally { setRefresh(n => n + 1); }
    },
    offer: () => save({ ...preferences, offered: true }, true),
    decline: () => save({ ...preferences, offered: true }),
  };
}
export type PracticeReminders = ReturnType<typeof usePracticeReminders>;
