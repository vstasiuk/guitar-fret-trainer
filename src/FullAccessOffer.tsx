import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, space, type } from './design';
import { fullAccessText } from './fullAccessText';
import { PathButton } from './LearningPathButton';
import type { Language } from './music';
import { themedStyles } from './theme';
import type { useFullAccess } from './useFullAccess';

type Access = ReturnType<typeof useFullAccess>;

export function FullAccessOffer({ language, access }: { language: Language; access: Access }) {
  const t = fullAccessText[language];
  const styles = useStyles();
  const close = () => access.setVisible(false);

  return <Modal visible={access.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>{t.title}</Text>
        <Text style={styles.body}>{access.full ? t.unlocked : t.details}</Text>
        {!access.full && <>
          {access.free && access.price && <PathButton disabled={access.busy || access.status === 'pending'}
            onPress={() => void access.transact('purchase')}>{t.purchase + ' · ' + access.price}</PathButton>}
          {(access.busy || (!access.status && !access.price)) &&
            <Text accessibilityLiveRegion="polite" style={styles.body}>{t.checking}</Text>}
          {access.status && !access.busy &&
            <Text accessibilityLiveRegion="polite" style={styles.body}>{t[access.status]}</Text>}
          {access.status === 'unavailable' && !access.price && <PathButton secondary disabled={access.busy}
            onPress={() => void access.transact('retry')}>{t.retry}</PathButton>}
          <PathButton secondary disabled={access.busy}
            onPress={() => void access.transact('restore')}>{t.restore}</PathButton>
        </>}
        <PathButton secondary onPress={close}>{t.close}</PathButton>
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

export function FullAccessInvitation({ language, open, dismiss }: { language: Language; open: () => void; dismiss: () => void }) {
  const t = fullAccessText[language];
  const styles = useStyles();
  return <View style={styles.invitation}>
    <Text accessibilityRole="header" style={styles.title}>{t.progress}</Text>
    <Text style={styles.body}>{t.details}</Text>
    <PathButton onPress={open}>{t.unlock}</PathButton>
    <PathButton secondary onPress={dismiss}>{t.later}</PathButton>
  </View>;
}

const useStyles = themedStyles(p => StyleSheet.create({
  safe: { flex: 1, backgroundColor: p.background },
  content: { alignSelf: 'center', width: '100%', maxWidth: 560, gap: space.md, padding: space.xl },
  invitation: { padding: space.md, gap: space.sm, backgroundColor: p.tint, borderRadius: radius.lg },
  title: { ...type.heading, color: p.ink },
  body: { ...type.body, color: p.ink },
}));
