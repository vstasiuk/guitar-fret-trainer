import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChordDiagram } from './ChordDiagram';
import { chordTranslations } from './chordTranslations';
import { getCatalog } from './chords';
import { radius, space, type } from './design';
import { fingerNotationText, fingerQuestions, frettingFingers, littleFingerMarks, pickingFingers, pickingFingerSpanish } from './fingerNotationContent';
import type { Language } from './music';
import { learningPathText } from './learningPathTranslations';
import { themedStyles } from './theme';
import { translations } from './translations';

export function FingerNotationGuide({ language }: { language: Language }) {
  const t = fingerNotationText[language];
  const styles = useStyles();
  const example = getCatalog().find(chord => chord.id === 'Am')?.shapes[0];
  const pickingNames = [t.thumb, ...t.names.slice(0, 3)];
  return <View style={styles.guide}>
    <Text accessibilityRole="header" style={styles.heading}>{t.fretting}</Text>
    <View style={styles.legend}>{frettingFingers.map((finger, index) =>
      <FingerLabel key={finger} symbol={finger} name={t.names[index]} />
    )}</View>
    {example && <View style={styles.example}>
      <Text style={styles.heading}>Am</Text>
      <ChordDiagram shape={example} fretLabel={chordTranslations[language].fret} />
    </View>}
    <Text accessibilityRole="header" style={styles.heading}>{t.picking}</Text>
    <View style={styles.details}>{pickingFingers.map((letter, index) =>
      <FingerLabel key={letter} symbol={letter.toUpperCase()} name={pickingNames[index]}
        spanish={pickingFingerSpanish[index]} detail={t.pickingStrings[index]} />
    )}</View>
    <Text style={styles.detail}>{t.pickingTip}</Text>
    <Text accessibilityRole="header" style={styles.heading}>{t.littleFinger}</Text>
    <Text style={styles.text}>{t.littleFingerIntro}</Text>
    <View style={styles.details}>{littleFingerMarks.map((mark, index) =>
      <FingerLabel key={mark} symbol={mark} detail={t.littleFingerVariants[index]} />
    )}</View>
    <Text style={styles.detail}>{t.littleFingerTip}</Text>
  </View>;
}

function FingerLabel({ symbol, name, spanish, detail }: {
  symbol: string | number; name?: string; spanish?: string; detail?: string;
}) {
  const styles = useStyles();
  return <View style={[styles.entry, detail && styles.detailEntry]}>
    <Text style={styles.symbol}>{symbol}</Text>
    <View style={styles.label}>
      {name && <Text style={styles.text}>{name}{spanish && <> · <Text style={styles.spanish}>{spanish}</Text></>}</Text>}
      {detail && <Text style={name ? styles.detail : styles.text}>{detail}</Text>}
    </View>
  </View>;
}

export function FingerNotationQuiz({ language, onProgress, onSolved }: {
  language: Language; onProgress: (count: number) => void; onSolved?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [mistake, setMistake] = useState(false);
  const answeredThrough = useRef(0);
  const t = fingerNotationText[language];
  const ui = translations[language];
  const styles = useStyles();
  const question = fingerQuestions[index];
  if (!question) return <Text accessibilityLiveRegion="polite" style={styles.correct}>✓ {learningPathText[language].completed}</Text>;

  return <View style={styles.guide}>
    <Text accessibilityRole="header" style={styles.heading}>
      {question.askForNumber ? t.whichNumber(t.names[question.finger - 1]) : t.whichFinger(question.finger)}
    </Text>
    <View style={styles.legend}>{frettingFingers.map(finger =>
      <Pressable key={finger} accessibilityRole="button" style={({ pressed }) => [styles.option, pressed && styles.pressed]}
        onPress={() => {
          if (answeredThrough.current !== index) return;
          if (finger !== question.finger) {
            setMistake(true);
            return;
          }
          const next = ++answeredThrough.current;
          setMistake(false);
          setIndex(next);
          onProgress(next);
          if (next === fingerQuestions.length) onSolved?.();
        }}>
        <Text style={styles.text}>{question.askForNumber ? finger : t.names[finger - 1]}</Text>
      </Pressable>
    )}</View>
    {mistake && <Text accessibilityLiveRegion="polite" style={styles.error}>{ui.tryAgain}</Text>}
  </View>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  guide: { gap: space.md },
  heading: { ...type.heading, color: p.ink },
  text: { ...type.body, color: p.ink },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  entry: { flexGrow: 1, flexBasis: '46%', flexDirection: 'row', alignItems: 'center', gap: space.sm,
    padding: space.sm, borderRadius: radius.md, backgroundColor: p.tint },
  details: { gap: space.sm },
  detailEntry: { flexGrow: 0, flexBasis: 'auto' },
  label: { flex: 1, gap: space.xs },
  detail: { ...type.caption, color: p.secondary },
  spanish: { fontStyle: 'italic' },
  symbol: { minWidth: 34, minHeight: 34, lineHeight: 34, borderRadius: radius.pill,
    paddingHorizontal: space.xs, backgroundColor: p.accent, color: p.onAccent, textAlign: 'center', fontSize: 18, fontWeight: '700' },
  example: { alignItems: 'center', padding: space.sm, backgroundColor: p.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: p.border },
  option: { flexGrow: 1, flexBasis: '46%', minHeight: 48, justifyContent: 'center', alignItems: 'center',
    padding: space.sm, backgroundColor: p.tint, borderRadius: radius.md },
  pressed: { opacity: 0.72 },
  correct: { ...type.body, color: p.success },
  error: { ...type.body, color: p.error },
}));
