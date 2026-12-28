import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { space, type } from './design';
import { SettingsChevron } from './settingsUI';
import { themedStyles } from './theme';

export function HelpDisclosure({ title, paragraphs }: { title: string; paragraphs: readonly string[] }) {
  const [expanded, setExpanded] = useState(false);
  const styles = useStyles();
  return <View style={styles.group}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
      onPress={() => setExpanded(value => !value)} style={styles.button}>
      <Text style={styles.label}>{title}</Text>
      <SettingsChevron expanded={expanded} />
    </Pressable>
    {expanded && <View style={styles.group}>
      {paragraphs.map(paragraph => <Text key={paragraph} style={styles.body}>{paragraph}</Text>)}
    </View>}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  group: { gap: space.sm },
  button: { minHeight: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.xs },
  label: { ...type.body, color: palette.accent, flexShrink: 1 },
  body: { ...type.body, color: palette.secondary },
}));
