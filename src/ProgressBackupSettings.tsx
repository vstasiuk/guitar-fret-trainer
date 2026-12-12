import { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { InvalidProgressBackup, maxBackupBytes } from './progressBackup';
import { exportProgress, importProgress } from './progressBackupStorage';
import { progressBackupTranslations } from './progressBackupTranslations';
import { SettingsDivider, SettingsGroup, SettingsRow } from './settingsUI';
import { themedStyles } from './theme';
import type { Language } from './music';

function pickerCancelled(error: unknown) {
  return error instanceof Error && 'code' in error && typeof error.code === 'string' && /_CANCELLED$|_CANCELED$/.test(error.code);
}

async function saveBackupFile() {
  const contents = await exportProgress();
  const folder = await Directory.pickDirectoryAsync();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `Guitar-Note-Quest-${timestamp}.json`;
  const staging = new File(Paths.cache, fileName);
  staging.create();
  try {
    await staging.write(contents);
    if ((staging.size ?? 0) > maxBackupBytes) throw new Error('Progress file exceeds the supported size');
    await staging.copy(folder);
    return fileName;
  } finally {
    try { staging.delete(); } catch { /* The staging file is in the cache. */ }
  }
}

export function ProgressBackupSettings({ language, onRestored }: { language: Language; onRestored: () => void }) {
  const text = progressBackupTranslations[language];
  const styles = useStyles();
  const [busy, setBusy] = useState(false);
  const actionInProgress = useRef(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();

  async function run(operation: 'import' | 'export') {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      if (operation === 'export') {
        setFeedback({ message: text.exported(await saveBackupFile()) });
        return;
      }
      const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
      if (picked.canceled) return;
      if ((picked.result.size ?? 0) > maxBackupBytes) throw new InvalidProgressBackup('File too large');
      const added = await importProgress(await picked.result.text());
      onRestored();
      setFeedback({ message: text.imported(added) });
    } catch (error) {
      if (!pickerCancelled(error)) {
        setFeedback({ message: error instanceof InvalidProgressBackup ? text.invalid : text.failed, error: true });
      }
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  return <SettingsGroup title={text.title}>
    <Text style={styles.secondary}>{text.hint}</Text>
    <SettingsRow icon="↑" label={text.export} disabled={busy} onPress={() => void run('export')} />
    <SettingsDivider />
    <SettingsRow icon="↓" label={text.import} disabled={busy} onPress={() => void run('import')} />
    {feedback && <Text accessibilityLiveRegion="polite" style={feedback.error ? styles.error : styles.secondary}>
      {feedback.message}
    </Text>}
  </SettingsGroup>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  secondary: { color: palette.secondary, fontSize: 14 },
  error: { color: palette.error, fontSize: 14 },
}));
