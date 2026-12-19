import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, type } from './design';
import { themedStyles, useTheme } from './theme';
import { chordTranslations } from './chordTranslations';
import { chordPracticeTranslations } from './chordPracticeTranslations';
import { translations } from './translations';
import { tunerTranslations } from './tunerTranslations';
import { metronomeTranslations } from './metronomeTranslations';
import type { Exercise, Settings } from './music';
import { learningSteps, nextLearningStep } from './learningPath';
import type { LearningProgress } from './learningPath';
import { learningPathText } from './learningPathTranslations';

type Tab = 'home' | 'history' | 'settings';
type Tool = 'tuner' | 'metronome' | 'map' | 'chords';
type Destination = Tool | 'practice-settings' | 'chord-practice' | 'theory' | 'learning-path' | 'melody-library';
type Props = {
  settings: Settings; ready: boolean; playable: boolean; findExercise: Exercise;
  path?: LearningProgress;
  libraryLabel: string;
  start: (exercise: Exercise) => void; open: (destination: Destination) => void; tapTitle: () => void;
};
function ExerciseTile({ label, guide, symbol, primary, compact, outline, disabled, onPress }: {
  label: string; guide?: string; symbol: string; primary?: boolean; compact?: boolean; outline?: boolean; disabled: boolean; onPress: () => void;
}) {
  const styles = useStyles();
  const { palette } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.tile, compact && styles.compactTile,
      primary && styles.primaryTile, outline && styles.outlineTile, (pressed || disabled) && styles.dim]}>
    <Text accessible={false} style={[styles.tileIcon, compact && styles.compactTileIcon, primary && { color: palette.onAccent }]}>{symbol}</Text>
    <View style={styles.tileCopy}>
      <Text style={[styles.tileLabel, primary && { color: palette.onAccent }]}>{label}</Text>
      {guide && <Text style={[styles.tileGuide, primary && { color: palette.onAccent }]}>{guide}</Text>}
    </View>
    <Text accessible={false} style={[styles.tileArrow, compact && styles.compactTileArrow, primary && { color: palette.onAccent }]}>›</Text>
  </Pressable>;
}

export function PracticeHome({ settings, ready, playable, findExercise, path, libraryLabel, start, open, tapTitle }: Props) {
  const styles = useStyles();
  const t = translations[settings.language];
  const learning = learningPathText[settings.language];
  const nextStep = path && nextLearningStep(path);
  const tools: { page: Tool; icon: string; label: string; disabled?: boolean }[] = [
    { page: 'chords', icon: '♫', label: chordTranslations[settings.language].title, disabled: !ready },
    { page: 'tuner', icon: '∿', label: tunerTranslations[settings.language].title },
    { page: 'metronome', icon: '◴', label: metronomeTranslations[settings.language].title },
    { page: 'map', icon: '▦', label: t.map, disabled: !ready },
  ];
  return <>
    <View style={styles.headerText}>
      <Text onPress={tapTitle} style={styles.brand}>Guitar Note Quest</Text>
      <Text accessibilityRole="header" style={styles.title}>{learning.title}</Text>
    </View>
    <Pressable accessibilityRole="button" onPress={() => open('learning-path')}
      style={({ pressed }) => [styles.pathCard, pressed && styles.dim]}>
      <Text style={styles.pathTitle}>{learning.chapter}</Text>
      <Text style={styles.pathText}>{nextStep && path?.started ? learning.steps[nextStep][0] : path?.started ? learning.finished : learning.goal}</Text>
      {!!path?.started && <Text style={styles.pathText}>{learning.progress(path.completed.length, learningSteps.length)}</Text>}
      <Text style={styles.pathAction}>{path?.started ? nextStep ? learning.resume : learning.review : learning.begin} ›</Text>
    </Pressable>
    <ExerciseTile label={libraryLabel} symbol="♬" compact outline disabled={!ready} onPress={() => open('melody-library')} />
    <View style={styles.practiceBlock}>
      <Text accessibilityRole="header" style={styles.section}>{t.practiceTitle}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t.configurePractice + ', ' + t.modes[settings.mode] + ', ' + t.fretRange(settings.first, settings.last)}
        accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={() => open('practice-settings')} style={({ pressed }) => [styles.hero, pressed && styles.dim]}>
        <View style={styles.heroAction}>
          <Text style={styles.heroActionLabel}>{t.configurePractice}</Text>
          <Text accessible={false} style={styles.heroArrow}>›</Text>
        </View>
        <View style={styles.heroTop}>
          <Text style={styles.range}>{t.fretRange(settings.first, settings.last)}</Text>
          <View style={styles.modeBadge}><Text style={styles.modeText}>{t.modes[settings.mode]}</Text></View>
        </View>
      </Pressable>
      <Text accessibilityRole="header" style={styles.section}>{t.exerciseSection}</Text>
      <View style={styles.tiles}>
        <ExerciseTile label={t.exercises.name} guide={learning.practiceGuides[0]} symbol="♪" primary disabled={!playable} onPress={() => start('name')} />
        <ExerciseTile label={t.exercises[findExercise]} guide={learning.practiceGuides[findExercise === 'find-all' ? 2 : 1]} symbol="◎" disabled={!playable} onPress={() => start(findExercise)} />
      </View>
      {ready && !playable && <Text style={styles.error}>{t.emptyRange}</Text>}
      <ExerciseTile label={chordPracticeTranslations[settings.language].title} symbol="⇄" compact disabled={!ready}
        onPress={() => open('chord-practice')} />
    </View>
    <ExerciseTile label={t.theoryShort} guide={learning.theoryGuide} symbol="≡" compact outline disabled={!ready} onPress={() => open('theory')} />
    <Text accessibilityRole="header" style={styles.section}>{t.toolSection}</Text>
    <View style={styles.toolCard}>
      {tools.map((tool, index) => <Pressable key={tool.page} accessibilityRole="button" accessibilityState={{ disabled: !!tool.disabled }}
        disabled={tool.disabled} onPress={() => open(tool.page)} style={({ pressed }) => [styles.toolRow, index > 0 && styles.separator, (pressed || tool.disabled) && styles.dim]}>
        <View style={styles.toolIconBox}><Text accessible={false} style={styles.toolIcon}>{tool.icon}</Text></View>
        <Text style={styles.toolLabel}>{tool.label}</Text>
        <Text accessible={false} style={styles.chevron}>›</Text>
      </Pressable>)}
    </View>
  </>;
}

export function PracticeTabs({ active, language, ready, onSelect }: {
  active: Tab; language: Settings['language']; ready: boolean; onSelect: (page: Tab) => void;
}) {
  const styles = useStyles();
  const t = translations[language];
  const tabs: { page: Tab; icon: string; label: string }[] = [
    { page: 'home', icon: '♪', label: t.practiceTitle },
    { page: 'history', icon: '▥', label: t.progressTab },
    { page: 'settings', icon: '⚙︎', label: t.settings },
  ];
  return <View style={styles.tabs}>
    {tabs.map(tab => {
      const selected = active === tab.page;
      const disabled = tab.page === 'settings' && !ready;
      return <Pressable key={tab.page} accessibilityRole="tab" accessibilityState={{ selected, disabled }}
        disabled={disabled} onPress={() => onSelect(tab.page)} style={({ pressed }) => [styles.tab, (pressed || disabled) && styles.dim]}>
        <View style={[styles.tabIcon, selected && styles.activeTabIcon]}>
          <Text accessible={false} style={[styles.tabGlyph, selected && styles.activeTabText]}>{tab.icon}</Text>
        </View>
        <Text style={[styles.tabLabel, selected && styles.activeTabText]}>{tab.label}</Text>
      </Pressable>;
    })}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  headerText: { gap: 3 },
  brand: { ...type.caption, color: palette.secondary, fontWeight: '600' },
  title: { ...type.title, color: palette.ink },
  pathCard: { backgroundColor: palette.brand, borderRadius: radius.xl, padding: space.lg, gap: space.sm },
  pathTitle: { ...type.heading, color: palette.onBrand },
  pathText: { ...type.caption, color: palette.onBrand },
  pathAction: { ...type.button, color: palette.onBrand },
  practiceBlock: { gap: space.sm },
  hero: { backgroundColor: palette.tint, borderRadius: radius.xl, paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xs },
  heroTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  modeBadge: { backgroundColor: palette.surface, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  modeText: { color: palette.ink, ...type.caption, fontWeight: '600' },
  heroArrow: { color: palette.accent, fontSize: 22, lineHeight: 24 },
  heroAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  heroActionLabel: { flex: 1, color: palette.secondary, ...type.caption, fontWeight: '600' },
  range: { color: palette.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.4, flexShrink: 1 },
  section: { color: palette.secondary, ...type.caption, fontWeight: '600', marginTop: space.sm, letterSpacing: 0.7 },
  tiles: { flexDirection: 'row', gap: space.md, alignItems: 'stretch' },
  tile: { flex: 1, minWidth: 0, backgroundColor: palette.tint, borderRadius: radius.lg, minHeight: 120, padding: space.md, gap: space.sm },
  compactTile: { flexGrow: 0, flexBasis: 'auto', flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: space.sm },
  outlineTile: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  primaryTile: { backgroundColor: palette.accent },
  tileIcon: { color: palette.accent, fontSize: 30, fontWeight: '600' },
  compactTileIcon: { fontSize: 24 },
  tileCopy: { flex: 1, gap: space.xs },
  tileLabel: { color: palette.ink, ...type.body, fontWeight: '600' },
  tileGuide: { color: palette.secondary, ...type.caption },
  tileArrow: { color: palette.accent, fontSize: 22, alignSelf: 'flex-end', lineHeight: 22 },
  compactTileArrow: { alignSelf: 'center' },
  dim: { opacity: 0.58 },
  error: { color: palette.error },
  toolCard: { backgroundColor: palette.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border, paddingHorizontal: space.md },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  toolIconBox: { width: 34, height: 34, borderRadius: radius.sm, backgroundColor: palette.tint, alignItems: 'center', justifyContent: 'center' },
  toolIcon: { color: palette.accent, fontSize: 24, fontWeight: '600' },
  toolLabel: { flex: 1, ...type.body, color: palette.ink },
  chevron: { color: palette.secondary, fontSize: 24 },
  tabs: { flexDirection: 'row', backgroundColor: palette.surface, borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.border, paddingHorizontal: space.sm, paddingVertical: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 2, minHeight: 50, justifyContent: 'center', paddingHorizontal: 2 },
  tabIcon: { width: 52, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, overflow: 'hidden' },
  activeTabIcon: { backgroundColor: palette.tint, borderRadius: 15 },
  tabGlyph: { fontSize: 23, color: palette.secondary },
  tabLabel: { fontSize: 11, color: palette.secondary, textAlign: 'center' },
  activeTabText: { color: palette.accent, fontWeight: '700' },
}));
