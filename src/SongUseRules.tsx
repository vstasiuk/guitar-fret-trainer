import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, space, type } from './design';
import { PathButton } from './LearningPathButton';
import type { Language } from './music';
import { themedStyles } from './theme';

const rulesText = {
  uk: {
    title: 'Правила використання пісень', close: 'Закрити',
    body: 'Пісні та акордові підбори з каталогу Guitar Note Quest призначені лише для особистого використання та практики.',
  },
  en: {
    title: 'Song usage rules', close: 'Close',
    body: 'Songs and chord sheets in the Guitar Note Quest catalog are for personal use and practice only.',
  },
  de: {
    title: 'Nutzungsregeln für Songs', close: 'Schließen',
    body: 'Die Songs und Akkordblätter im Guitar Note Quest-Katalog sind ausschließlich für die persönliche Nutzung und zum Üben bestimmt.',
  },
  fr: {
    title: 'Règles d’utilisation des chansons', close: 'Fermer',
    body: 'Les chansons et grilles d’accords du catalogue Guitar Note Quest sont réservées à l’usage et à la pratique personnels.',
  },
  es: {
    title: 'Reglas de uso de las canciones', close: 'Cerrar',
    body: 'Las canciones y las hojas de acordes del catálogo de Guitar Note Quest son solo para uso personal y práctica.',
  },
} satisfies Record<Language, { title: string; close: string; body: string }>;

export function SongUseRules({ language }: { language: Language }) {
  const styles = useStyles();
  const t = rulesText[language];
  const [visible, setVisible] = useState(false);
  const close = () => setVisible(false);

  return <>
    <Pressable accessibilityRole="link" onPress={() => setVisible(true)} style={styles.link}>
      <Text style={styles.linkText}>{t.title}</Text>
    </Pressable>
    {visible && <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SafeAreaView style={styles.modal} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>{t.title}</Text>
          <Text style={styles.body}>{t.body}</Text>
          <PathButton onPress={close}>{t.close}</PathButton>
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  link: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center',
    borderRadius: radius.sm, paddingHorizontal: space.xs },
  linkText: { ...type.caption, color: palette.accent, textDecorationLine: 'underline' },
  modal: { flex: 1, backgroundColor: palette.surface },
  content: { padding: space.md, gap: space.md },
  title: { ...type.heading, color: palette.ink },
  body: { ...type.body, color: palette.ink },
}));
