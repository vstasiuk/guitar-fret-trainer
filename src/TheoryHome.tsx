import { advancedTheory } from './fullAccessContent';
import { fullAccessText } from './fullAccessText';
import { Fragment, useMemo } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { capoText } from './capoTranslations';
import { radius, space, type } from './design';
import { expandedLabels } from './expandedTheory';
import type { Language } from './music';
import { CollapsibleSettingsGroup, SettingsDivider, SettingsGroup, SettingsRow, useSettingsStyles } from './settingsUI';
import { themedStyles, useTheme } from './theme';
import { searchTheoryGroups, theoryGroups, theoryLesson } from './theory';
import type { TheoryTopic } from './theory';
import { translations } from './translations';

const labels = {
  uk: { search: 'Пошук у теорії', topics: 'Теми', recent: 'Остання тема', quick: 'Шпаргалки', empty: 'За цим запитом нічого не знайдено.' },
  en: { search: 'Search theory', topics: 'Topics', recent: 'Last opened topic', quick: 'Quick reference', empty: 'No matches found.' },
  de: { search: 'Theorie durchsuchen', topics: 'Themen', recent: 'Zuletzt geöffnetes Thema', quick: 'Kurzreferenz', empty: 'Keine Treffer gefunden.' },
  fr: { search: 'Rechercher dans la théorie', topics: 'Thèmes', recent: 'Dernier thème consulté', quick: 'Aide-mémoire', empty: 'Aucun résultat.' },
  es: { search: 'Buscar en teoría', topics: 'Temas', recent: 'Último tema abierto', quick: 'Guía rápida', empty: 'No se encontraron resultados.' },
};

const quickTopics = [
  { topic: 'standardTuning', icon: '∿' },
  { topic: 'fingers', icon: '☝︎' },
  { topic: 'durations', icon: '♩' },
  { topic: 'triads', icon: '♫' },
] as const;

export function TheoryHome({ language, fullAccess, ready, recent, libraryLabel, query, onQueryChange, onTopic, onLibrary, onCapo, onMap }: {
  language: Language; fullAccess: boolean; ready: boolean; recent?: TheoryTopic; libraryLabel: string; query: string;
  onQueryChange: (query: string) => void;
  onTopic: (topic: TheoryTopic) => void; onLibrary: () => void; onCapo: () => void; onMap: () => void;
}) {
  const styles = useStyles();
  const settingsStyles = useSettingsStyles();
  const { mode, palette } = useTheme();
  const t = labels[language];
  const searching = query.trim().length > 0;
  const { groups, matchesCapo, matchesLibrary, matchesMap } = useMemo(
    () => searchTheoryGroups(language, query, libraryLabel), [language, query, libraryLabel]);
  const hasTopics = matchesMap || groups.some(group => group.length > 0);
  const groupLabels = expandedLabels[language].groups;
  const locked = fullAccessText[language].locked;
  function topicRow(topic: TheoryTopic, index: number, icon = '♪') {
    return <Fragment key={topic}>
      {index > 0 && <SettingsDivider />}
      <SettingsRow icon={icon} label={theoryLesson(language, topic).title} value={!fullAccess && advancedTheory.has(topic) ? locked : undefined} onPress={() => onTopic(topic)} />
    </Fragment>;
  }

  return <>
    <TextInput accessibilityLabel={t.search} placeholder={t.search} placeholderTextColor={palette.secondary}
      keyboardAppearance={mode} returnKeyType="search" clearButtonMode="while-editing" autoCapitalize="none"
      value={query} onChangeText={onQueryChange} style={styles.search} />
    {!searching && recent && <View style={settingsStyles.card}>
      <SettingsRow icon="↻" label={t.recent} value={theoryLesson(language, recent).title} onPress={() => onTopic(recent)} />
    </View>}
    {(!searching || matchesLibrary) && <View style={settingsStyles.card}>
      <SettingsRow icon="♬" label={libraryLabel} value={fullAccess ? undefined : locked} onPress={onLibrary} />
    </View>}
    {matchesCapo && <View style={settingsStyles.card}>
      <SettingsRow icon="♯" label={capoText[language].calculator} onPress={onCapo} />
    </View>}
    {hasTopics && <View style={styles.topics}>
      <Text accessibilityRole="header" style={styles.section}>{t.topics}</Text>
      {theoryGroups.map((group, index) => {
        const matches = groups[index];
        const showMap = matchesMap && group.some(topic => topic === 'frets');
        if (!matches.length && !showMap) return null;
        const rows = <>
          {showMap && <SettingsRow icon="▦" label={translations[language].map} onPress={onMap} disabled={!ready} />}
          {matches.map((topic, i) => topicRow(topic, showMap ? i + 1 : i))}
        </>;
        return searching
          ? <SettingsGroup key={group[0]} title={groupLabels[index]}>{rows}</SettingsGroup>
          : <CollapsibleSettingsGroup key={group[0]} title={groupLabels[index]} icon="≡" initiallyExpanded={false}>
            {rows}
          </CollapsibleSettingsGroup>;
      })}
    </View>}
    {searching && !matchesCapo && !matchesLibrary && !hasTopics &&
      <Text accessibilityLiveRegion="polite" style={styles.empty}>{t.empty}</Text>}
    {!searching && <SettingsGroup title={t.quick}>
      <SettingsRow icon="▦" label={translations[language].map} onPress={onMap} disabled={!ready} />
      {quickTopics.map(({ topic, icon }, index) => topicRow(topic, index + 1, icon))}
    </SettingsGroup>}
  </>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  search: { ...type.body, color: palette.ink, backgroundColor: palette.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: palette.border, minHeight: 48, paddingHorizontal: space.md, paddingVertical: space.sm },
  topics: { gap: space.sm },
  section: { ...type.heading, color: palette.ink },
  empty: { ...type.body, color: palette.secondary, paddingVertical: space.sm },
}));
