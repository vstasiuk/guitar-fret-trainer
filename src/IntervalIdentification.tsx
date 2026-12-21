import { useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { harmonyText, intervalName } from './harmonyTranslations';
import { HarmonyChoices, useHarmonyStyles } from './HarmonyUI';
import { makeIntervalIdentificationQuestions } from './intervalIdentificationQuestions';
import { intervalTheoryText } from './intervalTheoryText';
import { degreeSemitones, intervalDegreeCount } from './intervals';
import { PathButton } from './LearningPathButton';
import { showNoteNames } from './music';
import type { Language } from './music';
import { translations } from './translations';

export function IntervalMeasurements({ degree, semitones, language }: { degree: string; semitones: number; language: Language }) {
  const styles = useHarmonyStyles();
  const text = intervalTheoryText[language];
  const tones = new Intl.NumberFormat(language).format(semitones / 2);
  return <Text style={styles.body} accessibilityLiveRegion="polite">
    {text.degrees} {intervalDegreeCount(degree)} · {text.semitones} {semitones} · {text.tones} {tones}
  </Text>;
}

export function IntervalIdentificationButton({ language }: { language: Language }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return <>
    <PathButton secondary onPress={() => setOpen(true)}>{intervalTheoryText[language].identify}</PathButton>
    {open && <Modal visible animationType="fade" onRequestClose={close}
      supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
      <IntervalIdentification language={language} onClose={close} />
    </Modal>}
  </>;
}

function IntervalIdentification({ language, onClose }: { language: Language; onClose: () => void }) {
  const styles = useHarmonyStyles();
  const text = intervalTheoryText[language];
  const ui = translations[language];
  const harmony = harmonyText[language];
  const [answers, setAnswers] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [questions, setQuestions] = useState(() => makeIntervalIdentificationQuestions());
  const question = questions[index];
  const answer = answers[index];
  const score = answers.filter((choice, i) => choice === questions[i].degree).length;

  return <SafeAreaView style={styles.modal}>
    <ScrollView contentContainerStyle={styles.scroll}>
      <PathButton secondary onPress={onClose}>{text.close}</PathButton>
      <Text accessibilityRole="header" style={styles.heading}>{text.identify}</Text>
      {question ? <View style={styles.card}>
        <Text style={styles.secondary}>{ui.question(index + 1, questions.length)}</Text>
        <Text style={styles.body}>{text.instruction}</Text>
        <Text style={styles.heading}>{question.notes.map(note => showNoteNames(note, language)).join(' → ')}</Text>
        <HarmonyChoices options={question.options.map(value => ({ value, label: intervalName(value, language) }))}
          selected={question.options.filter(value => value === answer)} disabled={answer !== undefined}
          onSelect={value => setAnswers(current => current.length === index ? [...current, value] : current)} />
        {answer !== undefined && <>
          <Text accessibilityLiveRegion="polite" style={answer === question.degree ? styles.good : styles.error}>
            {answer === question.degree ? harmony.right : text.answer} · {intervalName(question.degree, language)}
          </Text>
          <IntervalMeasurements degree={question.degree} semitones={degreeSemitones(question.degree)} language={language} />
          <PathButton onPress={() => setIndex(current => current === index ? current + 1 : current)}>{ui.next}</PathButton>
        </>}
      </View> : <View style={styles.card}>
        <Text accessibilityLiveRegion="polite" style={styles.heading}>{harmony.done} · {score}/{questions.length}</Text>
        <PathButton onPress={() => {
          setQuestions(makeIntervalIdentificationQuestions(questions));
          setAnswers([]);
          setIndex(0);
        }}>{harmony.restart}</PathButton>
      </View>}
    </ScrollView>
  </SafeAreaView>;
}
