import { useRef } from 'react';
import type { ComponentRef } from 'react';

import { Alert, Share, StyleSheet, View, findNodeHandle } from 'react-native';
import { appShareMessage, appShareText } from './appShare';
import type { Language } from './music';
import { SettingsRow } from './settingsUI';
import { appStoreUrl, playStoreUrl } from './storeLinks';
import { themedStyles } from './theme';

export function ShareAppSettings({ language, platform }: {
  language: Language;
  platform: 'ios' | 'android';
}) {
  const styles = useStyles();
  const shareAnchor = useRef<ComponentRef<typeof View>>(null);
  const text = appShareText[language];
  const message = appShareMessage(language, platform, { appStore: appStoreUrl, playStore: playStoreUrl });

  async function share() {
    try {
      await Share.share({ message, title: 'Guitar Note Quest' }, {
        subject: 'Guitar Note Quest',
        dialogTitle: text.share,
        anchor: findNodeHandle(shareAnchor.current) ?? undefined,
      });
    } catch {
      Alert.alert(text.share, text.shareError);
    }
  }

  const icon = <View style={styles.icon}>
    <View style={styles.box}>
      <View style={styles.shoulder} />
      <View style={styles.shoulder} />
    </View>
    <View style={styles.shaft} />
    <View style={styles.arrow} />
  </View>;

  return <View ref={shareAnchor} collapsable={false}>
    <SettingsRow icon={icon} label={text.share} onPress={() => void share()} />
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  icon: { width: 20, height: 21, alignItems: 'center' },
  box: { position: 'absolute', bottom: 0, width: 16, height: 13, flexDirection: 'row', justifyContent: 'space-between',
    borderWidth: 1.6, borderTopWidth: 0, borderRadius: 2, borderColor: palette.accent },
  shoulder: { width: 4, height: 1.6, backgroundColor: palette.accent },
  shaft: { position: 'absolute', top: 2, width: 1.6, height: 12, backgroundColor: palette.accent },
  arrow: { position: 'absolute', top: 2, width: 7, height: 7, borderTopWidth: 1.6, borderLeftWidth: 1.6,
    borderColor: palette.accent, transform: [{ rotate: '45deg' }] },
}));
