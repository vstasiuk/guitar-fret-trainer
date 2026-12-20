import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';

import { AccessibilityInfo, Alert, Clipboard, Share, View, findNodeHandle } from 'react-native';
import { appShareMessage, appShareText } from './appShare';
import type { Language } from './music';
import { SettingsDivider, SettingsRow } from './settingsUI';
import { appStoreUrl, playStoreUrl } from './storeLinks';

export function ShareAppSettings({ language, platform }: {
  language: Language;
  platform: 'ios' | 'android';
}) {
  const shareAnchor = useRef<ComponentRef<typeof View>>(null);
  const [copiedMessage, setCopiedMessage] = useState<string>();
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

  function copy() {
    try {
      Clipboard.setString(message);
      setCopiedMessage(message);
      AccessibilityInfo.announceForAccessibility(text.copied);
    } catch {
      Alert.alert(text.copy, text.copyError);
    }
  }

  return <>
    <View ref={shareAnchor} collapsable={false}>
      <SettingsRow icon="↗" label={text.share} onPress={() => void share()} />
    </View>
    <SettingsDivider />
    <SettingsRow icon="▤" label={text.copy} value={copiedMessage === message ? text.copied : undefined} onPress={copy} />
  </>;
}
