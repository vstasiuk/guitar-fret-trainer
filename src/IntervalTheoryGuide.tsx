import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { space, type } from './design';
import { intervalName } from './harmonyTranslations';
import { intervalTheoryText } from './intervalTheoryText';
import { degreeSemitones, intervalDegreeCount, intervalDegrees, noteAtDegree } from './intervals';
import type { Language } from './music';
import { themedStyles } from './theme';

const ukAbbreviations = ['ч.1', 'м.2', 'в.2', 'м.3', 'в.3', 'ч.4', 'зб.4', 'зм.5', 'ч.5', 'м.6', 'в.6', 'м.7', 'в.7', 'ч.8'];

export function IntervalTheoryGuide({ language }: { language: Language }) {
  const styles = useStyles();
  const text = intervalTheoryText[language];
  const decimal = new Intl.NumberFormat(language);

  return <>
    <Text style={styles.body}>{text.naming}</Text>
    <Text style={styles.body}>{text.guitar}</Text>
    <Text accessibilityRole="header" style={styles.heading}>{text.simple}</Text>
    <ScrollView horizontal nestedScrollEnabled contentContainerStyle={styles.tableScroll}>
      <View style={styles.table}>
        <View style={[styles.row, styles.header]}>
          <Text style={[styles.cell, styles.numeric, styles.degree, styles.headerText]}>{text.degrees}</Text>
          <Text style={[styles.cell, styles.name, styles.headerText]}>{text.name}</Text>
          <Text style={[styles.cell, styles.numeric, styles.semitones, styles.headerText]}>{text.semitones}</Text>
          <Text style={[styles.cell, styles.numeric, styles.tones, styles.headerText]}>{text.tones}</Text>
        </View>
        {intervalDegrees.map((degree, index) => {
          const count = intervalDegreeCount(degree);
          const name = intervalName(degree, language);
          const semitones = degreeSemitones(degree);
          const tones = decimal.format(semitones / 2);
          const example = `C4–${noteAtDegree('C', degree)}${degree === '8' ? 5 : 4}`;
          return <View key={degree} style={[styles.row, styles.rule]} accessible
            accessibilityLabel={`${name}. ${example}. ${text.degrees}: ${count}. ${text.semitones}: ${semitones}. ${text.tones}: ${tones}.`}>
            <Text style={[styles.cell, styles.numeric, styles.degree]}>{count}</Text>
            <View style={styles.name}>
              <Text style={styles.cell}>{name}{language === 'uk' ? ` (${ukAbbreviations[index]})` : ''}</Text>
              <Text style={styles.example}>{example} · {degree}</Text>
            </View>
            <Text style={[styles.cell, styles.numeric, styles.semitones]}>{semitones}</Text>
            <Text style={[styles.cell, styles.numeric, styles.tones]}>{tones}</Text>
          </View>;
        })}
      </View>
    </ScrollView>
    <Text style={styles.body}>{text.tritone}</Text>
  </>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  body: { ...type.body, color: palette.ink },
  heading: { ...type.heading, color: palette.ink },
  tableScroll: { flexGrow: 1 },
  table: { flexGrow: 1, minWidth: 320, borderWidth: 1, borderColor: palette.border, borderRadius: 10, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm },
  header: { backgroundColor: palette.tint },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  cell: { color: palette.ink, fontSize: 14 },
  headerText: { fontWeight: '700', fontSize: 12 },
  name: { flex: 1, paddingHorizontal: space.xs },
  numeric: { textAlign: 'center', paddingHorizontal: 2, fontVariant: ['tabular-nums'] },
  degree: { width: 56 },
  semitones: { width: 72 },
  tones: { width: 62 },
  example: { ...type.caption, color: palette.secondary, marginTop: 2 },
}));
