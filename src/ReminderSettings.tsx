import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { Settings } from './music';
import { getReminderDiagnostics, getTestReminderState, openReminderSystemSettings, type ReminderDiagnostics } from './nativeReminders';
import { SettingsChevron, SettingsDivider, SettingsIcon, SettingsRow, settingsColors, ui } from './settingsUI';
import { reminderDayGap, reminderDayLayout } from './reminderDayLayout';
import { editReminderTime, parseReminderTime } from './reminderTime';
import { reminderRecoveryAction } from './reminderStatus';
import { reminderText } from './reminderTranslations';
import type { PracticeReminders } from './usePracticeReminders';

type Props = { language: Settings['language']; reminders: PracticeReminders };
const formatTime = (hour: number, minute: number) => [hour, minute].map(n => String(n).padStart(2, '0')).join(':');

function Action({ label, onPress, disabled, primary }: { label: string; onPress: () => void; disabled?: boolean; primary?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.action, primary && styles.primary, (disabled || pressed) && { opacity: 0.5 }]}>
    <Text style={[styles.label, primary && { color: "#fff", textAlign: "center" }]}>{label}</Text>
  </Pressable>;
}

export function ReminderSettings({ language, reminders: r }: Props) {
  const t = reminderText[language];
  const [expanded, setExpanded] = useState(false);
  const [daysWidth, setDaysWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const dayLayout = reminderDayLayout(daysWidth, fontScale);
  const [devExpanded, setDevExpanded] = useState(true);
  const [draft, setDraft] = useState(r.preferences);
  const [time, setTime] = useState(formatTime(draft.hour, draft.minute));
  useEffect(() => {
    setDraft(r.preferences);
    setTime(formatTime(r.preferences.hour, r.preferences.minute));
  }, [r.preferences]);

  const systemSettings = () => void openReminderSystemSettings(language).catch(() => Alert.alert(t.title, t.scheduleError)).finally(r.refreshDiagnostics);
  const recovery = r.supported && r.preferences.enabled ? reminderRecoveryAction(r.status, r.diagnostics) : undefined;
  const warning = Boolean(recovery);
  const switchColors = { trackColor: { false: '#C5C9BE', true: settingsColors.accent }, thumbColor: '#FFFFFF', ios_backgroundColor: '#C5C9BE' };
  const parsedTime = parseReminderTime(time);
  function save() {
    if (draft.enabled && !parsedTime) {
      Alert.alert(t.title, t.invalidTime);
      return;
    }
    void r.save({ ...draft, hour: draft.enabled && parsedTime ? parsedTime.hour : r.preferences.hour, minute: draft.enabled && parsedTime ? parsedTime.minute : r.preferences.minute, offered: true }, draft.enabled || draft.streakEnabled);
  }
  return <>
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={ui.row}>
        <SettingsIcon symbol="🔔︎" />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={ui.label}>{t.title}</Text>
          {!warning && <Text style={ui.muted}>{!r.supported ? t.unsupported : t[r.status]}{r.supported && r.status === 'active' ? ' · ' + formatTime(r.preferences.hour, r.preferences.minute) : ''}</Text>}
          {r.preferences.streakEnabled && r.supported && <Text style={ui.muted}>{t.streakSetting} · 21:30</Text>}
        </View>
        <SettingsChevron expanded={expanded} />
      </Pressable>
      {recovery && <View style={styles.warningPanel}>
        <Text accessibilityLiveRegion="polite" style={styles.warning}>{t[r.status]}</Text>
        <Action primary label={recovery === 'allow' ? t.allow : recovery === 'retry' ? t.retryStatus : t.settings} disabled={r.busy || !r.loaded} onPress={recovery === 'allow' ? r.offer : recovery === 'retry' ? r.refreshDiagnostics : systemSettings} />
      </View>}
      {expanded && <>
        <SettingsDivider />
        <View style={styles.row}><Text style={styles.label}>{t.enabled}</Text><Switch {...switchColors} accessibilityLabel={t.enabled} value={draft.enabled} disabled={!r.loaded || r.busy} onValueChange={enabled => setDraft({ ...draft, enabled })} /></View>
        {draft.enabled && <>
          <View style={styles.row}><Text style={styles.label}>{t.time}</Text><TextInput accessibilityLabel={t.time} style={styles.input} value={time} onChangeText={value => setTime(previous => editReminderTime(previous, value))} placeholder="19:00" selectTextOnFocus autoCorrect={false} autoCapitalize="none" /></View>
          <View style={styles.dayGroups} onLayout={({ nativeEvent }) => setDaysWidth(nativeEvent.layout.width)}>
            {dayLayout.rows.map(days => (
              <View key={days[0]} style={[styles.days, days.length === 2 && styles.weekend]}>
                {days.map(day => {
                  const selected = draft.days.includes(day);
                  return <Pressable key={day} accessibilityRole="button" accessibilityState={{ selected }}
                    style={[styles.day, { width: dayLayout.dayWidth }, days.length === 2 && styles.weekendDay, selected && styles.selected]}
                    onPress={() => {
                      if (selected && draft.days.length === 1) return;
                      setDraft({ ...draft, days: selected ? draft.days.filter(d => d !== day) : [...draft.days, day] });
                    }}>
                    <Text style={[styles.dayLabel, selected && { color: '#fff' }]}>{t.days[day]}</Text>
                  </Pressable>;
                })}
              </View>
            ))}
          </View>
          <View style={styles.row}><Text style={styles.label}>{t.skip}</Text><Switch {...switchColors} accessibilityLabel={t.skip} value={draft.skipActiveDay} onValueChange={skipActiveDay => setDraft({ ...draft, skipActiveDay })} /></View>
        </>}
        <SettingsDivider />
        <View style={styles.row}>
          <SettingsIcon symbol="🔥" />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={ui.label}>{t.streakSetting}</Text>
            <Text style={ui.muted}>{t.streakHint}</Text>
          </View>
          <Switch {...switchColors} accessibilityLabel={t.streakSetting} value={draft.streakEnabled} disabled={!r.loaded || r.busy}
            onValueChange={streakEnabled => setDraft({ ...draft, streakEnabled })} />
        </View>
        {!r.preferences.enabled && r.preferences.streakEnabled && r.supported && r.diagnostics &&
          (!r.diagnostics.allowed || r.diagnostics.channel === 'blocked' || r.diagnostics.channel === 'quiet') &&
          <Text style={styles.warning}>{!r.diagnostics.allowed || r.diagnostics.channel === 'blocked' ? t.permission : t.quiet}</Text>}
        <Action primary label={t.save} disabled={!r.loaded || r.busy || (draft.enabled && (!draft.days.length || !parsedTime))} onPress={save} />
        {r.supported && !warning && <SettingsRow icon="⚙" label={t.settings} onPress={systemSettings} />}
      </>}
    </View>
    {r.developer && <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: devExpanded }} onPress={() => setDevExpanded(!devExpanded)} style={styles.row}>
        <Text style={styles.heading}>{t.developer}</Text><SettingsChevron expanded={devExpanded} />
      </Pressable>
      {devExpanded && <>
        <View style={styles.row}><Text style={styles.label}>{t.developerEnabled}</Text><Switch {...switchColors} accessibilityLabel={t.developer} value={r.developer} onValueChange={r.changeDeveloper} /></View>
        <DeveloperReminderDiagnostics language={language} reminders={r} />
      </>}
    </View>}
  </>;
}

function DeveloperReminderDiagnostics({ language, reminders: r }: Props) {
  const t = reminderText[language];
  const [diagnostics, setDiagnostics] = useState<ReminderDiagnostics>();
  const [diagnosticError, setDiagnosticError] = useState<string>();
  const [testing, setTesting] = useState(false);
  const [testScheduled, setTestScheduled] = useState(false);
  const [testState, setTestState] = useState<Awaited<ReturnType<typeof getTestReminderState>>>();
  const [testError, setTestError] = useState<string>();
  const refreshDevice = useCallback(async () => {
    if (!r.supported) return;
    try {
      setDiagnostics(await getReminderDiagnostics(language));
      setDiagnosticError(undefined);
    } catch (error) { setDiagnosticError(String(error)); }
  }, [language, r.supported]);
  const refreshTest = useCallback(async () => {
    try {
      setTestState(await getTestReminderState());
      setTestError(undefined);
    } catch (error) { setTestError(String(error)); }
  }, []);
  useEffect(() => {
    void refreshDevice();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void refreshDevice();
        if (testScheduled) void refreshTest();
      }
    });
    return () => subscription.remove();
  }, [refreshDevice, refreshTest, testScheduled]);
  useEffect(() => {
    if (!testScheduled) return;
    const timer = setTimeout(() => void refreshTest(), 2500);
    return () => clearTimeout(timer);
  }, [testScheduled, refreshTest]);
  async function test() {
    setTesting(true);
    setTestScheduled(false);
    setTestState(undefined);
    setTestError(undefined);
    try {
      if (await r.test()) setTestScheduled(true);
      else Alert.alert(t.title, t.permission);
    } catch (error) {
      setTestError(String(error));
      Alert.alert(t.title, t.scheduleError);
    } finally {
      setTesting(false);
      void refreshDevice();
    }
  }
  return <>
    {!r.supported && <Text style={styles.muted}>{t.unsupported}</Text>}
    <Text style={styles.muted}>{t.pending}: {diagnostics?.scheduledCount ?? '—'}</Text>
    <Text style={styles.muted}>{t.next}: {diagnostics?.nextReminder?.toLocaleString(language) ?? '—'}</Text>
    <Text style={styles.muted}>{t.streakSetting}: {diagnostics?.nextStreakReminder?.toLocaleString(language) ?? '—'}</Text>
    {diagnostics?.ios && <Text style={styles.muted}>{[
      'iOS: ' + diagnostics.ios.authorization,
      'Banners: ' + String(diagnostics.ios.banners),
      'Sound: ' + String(diagnostics.ios.sound),
      'Lock screen: ' + String(diagnostics.ios.lockScreen),
      'Notification Center: ' + String(diagnostics.ios.notificationCenter),
    ].join('\n')}</Text>}
    {diagnostics?.androidImportance && <Text style={styles.muted}>Android: {diagnostics.androidImportance}</Text>}
    {diagnosticError && <Text style={styles.warning}>{diagnosticError}</Text>}
    <Action label={t.settings} disabled={!r.supported} onPress={() => void openReminderSystemSettings(language).catch(() => Alert.alert(t.title, t.scheduleError)).finally(() => {
      r.refreshDiagnostics();
      void refreshDevice();
    })} />
    <Action label={t.test} disabled={!r.supported || testing} onPress={() => void test()} />
    {testScheduled && <Text style={styles.muted}>{t.testScheduled}</Text>}
    {testState && <Text style={styles.muted}>{t.testState[testState]}</Text>}
    {testError && <Text style={styles.warning}>{testError}</Text>}
    <Action label={t.retryStatus} disabled={!r.supported} onPress={() => {
      r.refreshDiagnostics();
      void refreshDevice();
      if (testScheduled) void refreshTest();
    }} />
  </>;
}

export function ReminderInvitation({ language, reminders: r }: Props) {
  if (!r.supported || !r.loaded || (!r.preferences.enabled && !r.preferences.streakEnabled) || r.preferences.offered || !r.diagnostics || r.diagnostics.allowed) return null;
  const t = reminderText[language];
  return <View style={styles.card}>
    <Text style={styles.heading}>{t.title}</Text><Text style={styles.muted}>{t.invitation}</Text>
    <Action label={t.allow} disabled={r.busy} onPress={r.offer} />
    <Action label={t.later} disabled={r.busy} onPress={r.decline} />
  </View>;
}

const styles = StyleSheet.create({
  card: { padding: 10, gap: 7, borderRadius: 18, borderWidth: 1, borderColor: settingsColors.border, backgroundColor: settingsColors.surface },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 },
  heading: { fontSize: 18, fontWeight: '800', color: '#263F33', flexShrink: 1 },
  label: { color: '#254334', fontWeight: '700', fontSize: 16, flexShrink: 1 },
  muted: { color: '#505F53', fontSize: 14 },
  warningPanel: { padding: 12, borderRadius: 12, gap: 10, backgroundColor: "#F3E9D7" },
  primary: { backgroundColor: settingsColors.accent },
  warning: { color: '#88511D', fontSize: 14 },
  input: { minWidth: 90, borderWidth: 1, borderColor: '#CBD4C3', borderRadius: 10, padding: 10, color: '#263F33', fontSize: 18, textAlign: 'center' },
  action: { minHeight: 44, justifyContent: 'center', alignItems: 'center', padding: 10, backgroundColor: '#E5E9DA', borderRadius: 12 },
  dayGroups: { gap: reminderDayGap },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: reminderDayGap },
  weekend: { flexWrap: 'nowrap' },
  weekendDay: { flexShrink: 1 },
  day: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#CBD4C3', borderRadius: 10, paddingHorizontal: 2 },
  dayLabel: { fontSize: 14, fontWeight: '600', color: settingsColors.ink, textAlign: 'center' },
  selected: { backgroundColor: '#305D48', borderColor: '#305D48' },
});
