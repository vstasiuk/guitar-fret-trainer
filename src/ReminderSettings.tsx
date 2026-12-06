import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import type { Settings } from './music';
import { openReminderSystemSettings } from './nativeReminders';
import { reminderText } from './reminderTranslations';
import type { PracticeReminders } from './usePracticeReminders';

type Props = { language: Settings['language']; reminders: PracticeReminders };
const formatTime = (hour: number, minute: number) => [hour, minute].map(n => String(n).padStart(2, '0')).join(':');

function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, disabled && { opacity: 0.5 }]}>
    <Text style={styles.label}>{label}</Text>
  </Pressable>;
}

export function ReminderSettings({ language, reminders: r }: Props) {
  const t = reminderText[language];
  const [expanded, setExpanded] = useState(false);
  const [devExpanded, setDevExpanded] = useState(false);
  const [draft, setDraft] = useState(r.preferences);
  const [time, setTime] = useState(formatTime(draft.hour, draft.minute));
  useEffect(() => {
    setDraft(r.preferences);
    setTime(formatTime(r.preferences.hour, r.preferences.minute));
  }, [r.preferences]);

  const systemSettings = () => void openReminderSystemSettings(language).catch(() => Alert.alert(t.title, t.scheduleError)).finally(r.refreshDiagnostics);
  const warning = r.preferences.enabled && ['permission', 'quiet', 'scheduleError'].includes(r.status);
  function save() {
    const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
    if (draft.enabled && (!match || Number(match[1]) > 23 || Number(match[2]) > 59)) {
      Alert.alert(t.title, t.invalidTime);
      return;
    }
    void r.save({ ...draft, hour: draft.enabled && match ? Number(match[1]) : r.preferences.hour, minute: draft.enabled && match ? Number(match[2]) : r.preferences.minute, offered: true }, draft.enabled);
  }
  return <>
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.row}>
        <Text style={styles.heading}>{t.title}</Text><Text style={styles.label}>{expanded ? '⌃' : '⌄'}</Text>
      </Pressable>
      <Text style={warning ? styles.warning : styles.muted}>{!r.supported ? t.unsupported : t[r.status]}{r.supported && r.status === 'active' ? ' · ' + formatTime(r.preferences.hour, r.preferences.minute) : ''}</Text>
      {r.supported && warning && <>
        {r.status === 'permission' && <Action label={t.allow} disabled={r.busy || !r.loaded} onPress={r.offer} />}
        <Action label={t.settings} onPress={systemSettings} />
      </>}
      {expanded && <>
        <View style={styles.row}><Text style={styles.label}>{t.enabled}</Text><Switch accessibilityLabel={t.enabled} value={draft.enabled} disabled={!r.loaded || r.busy} onValueChange={enabled => setDraft({ ...draft, enabled })} /></View>
        {draft.enabled && <>
          <View style={styles.row}><Text style={styles.label}>{t.time}</Text><TextInput accessibilityLabel={t.time} style={styles.input} value={time} onChangeText={setTime} placeholder="19:00" maxLength={5} autoCorrect={false} /></View>
          <View style={styles.days}>{[1,2,3,4,5,6,0].map(day => {
            const selected = draft.days.includes(day);
            return <Pressable key={day} accessibilityRole="button" accessibilityState={{ selected }} style={[styles.day, selected && styles.selected]} onPress={() => {
              if (selected && draft.days.length === 1) return;
              setDraft({ ...draft, days: selected ? draft.days.filter(d => d !== day) : [...draft.days, day] });
            }}><Text style={[styles.label, selected && { color: '#fff' }]}>{t.days[day]}</Text></Pressable>;
          })}</View>
          <View style={styles.row}><Text style={styles.label}>{t.skip}</Text><Switch accessibilityLabel={t.skip} value={draft.skipActiveDay} onValueChange={skipActiveDay => setDraft({ ...draft, skipActiveDay })} /></View>
        </>}
        <Action label={t.save} disabled={!r.loaded || r.busy || (draft.enabled && !draft.days.length)} onPress={save} />
        {r.supported && !warning && <Action label={t.settings} onPress={systemSettings} />}
      </>}
    </View>
    {r.developer && <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: devExpanded }} onPress={() => setDevExpanded(!devExpanded)} style={styles.row}>
        <Text style={styles.heading}>{t.developer}</Text><Text style={styles.label}>{devExpanded ? '⌃' : '⌄'}</Text>
      </Pressable>
      {devExpanded && <>
        <View style={styles.row}><Text style={styles.label}>{t.developerEnabled}</Text><Switch accessibilityLabel={t.developer} value={r.developer} onValueChange={r.changeDeveloper} /></View>
        {r.supported && <>
          <Text style={styles.muted}>{t.pending}: {r.diagnostics?.scheduledCount ?? '—'}</Text>
          <Text style={styles.muted}>{t.next}: {r.diagnostics?.nextReminder?.toLocaleString(language) ?? '—'}</Text>
          {r.diagnostics?.ios && <Text style={styles.muted}>{[
            'iOS: ' + r.diagnostics.ios.authorization,
            'Banners: ' + String(r.diagnostics.ios.banners),
            'Sound: ' + String(r.diagnostics.ios.sound),
            'Lock screen: ' + String(r.diagnostics.ios.lockScreen),
            'Notification Center: ' + String(r.diagnostics.ios.notificationCenter),
          ].join('\n')}</Text>}
          {r.diagnostics?.androidImportance && <Text style={styles.muted}>Android: {r.diagnostics.androidImportance}</Text>}
          <Action label={t.test} onPress={() => void r.test().then(ok => { if (!ok) Alert.alert(t.title, t.permission); }).catch(() => Alert.alert(t.title, t.scheduleError))} />
        </>}
      </>}
    </View>}
  </>;
}

export function ReminderInvitation({ language, reminders: r }: Props) {
  if (!r.supported || !r.loaded || !r.preferences.enabled || r.preferences.offered || !r.diagnostics || r.diagnostics.allowed) return null;
  const t = reminderText[language];
  return <View style={styles.card}>
    <Text style={styles.heading}>{t.title}</Text><Text style={styles.muted}>{t.invitation}</Text>
    <Action label={t.allow} disabled={r.busy} onPress={r.offer} />
    <Action label={t.later} disabled={r.busy} onPress={r.decline} />
  </View>;
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 10, borderRadius: 14, borderWidth: 1, borderColor: '#CBD4C3', backgroundColor: '#FFFCF3' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44 },
  heading: { fontSize: 18, fontWeight: '800', color: '#263F33', flexShrink: 1 },
  label: { color: '#254334', fontWeight: '700', fontSize: 16, flexShrink: 1 },
  muted: { color: '#505F53', fontSize: 14 },
  warning: { color: '#88511D', fontSize: 14 },
  input: { minWidth: 90, borderWidth: 1, borderColor: '#CBD4C3', borderRadius: 10, padding: 10, color: '#263F33', fontSize: 18, textAlign: 'center' },
  action: { minHeight: 44, justifyContent: 'center', alignItems: 'center', padding: 10, backgroundColor: '#E5E9DA', borderRadius: 12 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#CBD4C3', borderRadius: 10, paddingHorizontal: 5 },
  selected: { backgroundColor: '#305D48', borderColor: '#305D48' },
});
