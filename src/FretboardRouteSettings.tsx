import { guitarPracticeTranslations } from './guitarPracticeTranslations';
import { noteFormats } from './music';
import type { Language } from './music';
import type { RoutePreferences } from './fretboardRoutes';
import { SettingsDivider, SettingsLabel, SettingsSegments } from './settingsUI';
import { translations } from './translations';

export function FretboardRouteSettings({ language, preferences, onChange }: {
  language: Language; preferences: RoutePreferences; onChange: (value: RoutePreferences) => void;
}) {
  const guitar = guitarPracticeTranslations[language];
  const text = translations[language];
  return <>
    <SettingsLabel icon="♪" label={guitar.input} />
    <SettingsSegments options={[{ value: 'touch', label: guitar.touch }, { value: 'guitar', label: guitar.guitar }]}
      value={preferences.input} onChange={input => onChange({ ...preferences, input })} />
    <SettingsDivider />
    <SettingsLabel icon="♫" label={text.findPromptSettings} />
    <SettingsSegments vertical options={noteFormats.map(value => ({ value, label: text.noteFormats[value] }))}
      value={preferences.format} onChange={format => onChange({ ...preferences, format })} />
  </>;
}
