import { useEffect, useState } from 'react';
import { capoText } from './capoTranslations';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MotionPressable } from './MotionPressable';
import { radius, space, type } from './design';
import { themedStyles, useTheme } from './theme';
import { chordTranslations } from './chordTranslations';
import { chordPracticeTranslations } from './chordPracticeTranslations';
import { fretboardRouteText } from './fretboardRouteText';
import { fretboardRoutes } from './fretboardRoutes';
import type { RouteInput } from './fretboardRoutes';
import { loadFretboardRouteStars } from './fretboardRouteStorage';
import { PracticeTabIcon } from './PracticeTabIcon';
import type { PracticeTabIconName } from './PracticeTabIcon';
import { translations } from './translations';
import { tunerTranslations } from './tunerTranslations';
import { metronomeTranslations } from './metronomeTranslations';
import type { Exercise, Settings } from './music';
import { learningSteps, nextLearningStep } from './learningPath';
import type { LearningProgress } from './learningPath';
import { learningPathText } from './learningPathTranslations';

const appIcon = require('../assets/app-icon.png');

type Tab = 'home' | 'theory-hub' | 'history' | 'settings';
type Tool = 'capo' | 'tuner' | 'metronome' | 'map' | 'chords';
type Destination = Tool | 'chord-practice' | 'learning-path' | 'fretboard-route';
type Props = {
  settings: Settings; ready: boolean; playable: boolean; findExercise: Exercise;
  path?: LearningProgress; routeInput: RouteInput;
  start: (exercise: Exercise) => void; open: (destination: Destination) => void; tapTitle: () => void;
};
function ExerciseTile({ label, guide, symbol, compact, accented, disabled, onPress }: {
  label: string; guide?: string; symbol: string; compact?: boolean; accented?: boolean;
  disabled: boolean; onPress: () => void;
}) {
  const styles = useStyles();
  const icon = <Text accessible={false} style={[styles.tileIcon, accented && styles.star]}>{symbol}</Text>;
  const title = <Text style={styles.tileLabel}>{label}</Text>;
  return <MotionPressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.tile, compact && styles.compactTile,
      (pressed || disabled) && styles.dim]}>
    {compact && icon}
    <View style={styles.tileCopy}>
      {compact ? title : <View style={styles.tileHeading}>{icon}{title}</View>}
      {guide && <Text style={[styles.tileGuide, accented && styles.star]}>{guide}</Text>}
    </View>
    {compact && <Text accessible={false} style={styles.chevron}>›</Text>}
  </MotionPressable>;
}

export function PracticeHome({ settings, ready, playable, findExercise, path, routeInput, start, open, tapTitle }: Props) {
  const styles = useStyles();
  const { palette } = useTheme();
  const t = translations[settings.language];
  const { width, fontScale } = useWindowDimensions();
  const stackExercises = width / fontScale < 360;
  const learning = learningPathText[settings.language];
  const nextStep = path ? nextLearningStep(path) : learningSteps[0];
  const [routeStars, setRouteStars] = useState<Awaited<ReturnType<typeof loadFretboardRouteStars>>>({});
  useEffect(() => {
    let active = true;
    loadFretboardRouteStars().then(stars => { if (active) setRouteStars(stars); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const routeText = fretboardRouteText[settings.language];
  const totalStars = fretboardRoutes.reduce((total, route) => total + (routeStars[route.id]?.[routeInput] ?? 0), 0);
  const completed = path?.completed.length ?? 0;
  const nextLesson = nextStep ? learning.steps[nextStep][0] : learning.finished;
  const pathLabel = [learning.title, nextLesson];
  if (path?.started) pathLabel.push(learning.progress(completed, learningSteps.length));
  const tools: { page: Tool; icon: string; label: string; disabled?: boolean }[] = [
    { page: 'tuner', icon: '∿', label: tunerTranslations[settings.language].title },
    { page: 'metronome', icon: '◴', label: metronomeTranslations[settings.language].title },
    { page: 'chords', icon: '♫', label: chordTranslations[settings.language].title, disabled: !ready },
    { page: 'capo', icon: '♯', label: capoText[settings.language].title },
    { page: 'map', icon: '▦', label: t.map, disabled: !ready },
  ];
  return <>
    <View style={styles.appHeading}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={appIcon} style={styles.appIcon} accessible={false} />
        <View pointerEvents="none" style={styles.holidayHat}>
          <View style={styles.hatCrown} />
          <View style={styles.hatBrim} />
          <View style={styles.hatPom} />
        </View>
      </View>
      <Text onPress={tapTitle} accessibilityRole="header" style={styles.title}>Guitar Note Quest</Text>
    </View>
    <MotionPressable accessibilityRole="button" accessibilityLabel={pathLabel.join(', ')} onPress={() => open('learning-path')}
      style={({ pressed }) => [styles.pathCard, pressed && styles.dim]}>
      <View style={styles.pathHeading}>
        <LearningPathIcon color={palette.onBrand} surfaceColor={palette.brand} />
        <Text style={styles.pathTitle}>{learning.title}</Text>
        <Text accessible={false} style={[styles.chevron, styles.pathChevron]}>›</Text>
      </View>
      <Text style={styles.pathText}>{nextLesson}</Text>
      {path?.started && <View style={styles.pathProgress} accessibilityRole="progressbar"
        accessibilityLabel={learning.progress(completed, learningSteps.length)}
        accessibilityValue={{ min: 0, max: learningSteps.length, now: completed }}>
        <View style={styles.pathTrack}>
          <View style={[styles.pathFill, { width: `${completed / learningSteps.length * 100}%` }]} />
        </View>
        <Text accessible={false} style={styles.pathProgressCount}>{completed} / {learningSteps.length}</Text>
      </View>}
    </MotionPressable>
    <View style={styles.practiceBlock}>
      <Text accessibilityRole="header" style={styles.section}>{t.exerciseSection}</Text>
      <View style={[styles.tiles, stackExercises && styles.stackedTiles]}>
        <ExerciseTile label={t.exercises.name} guide={learning.practiceGuides[0]} symbol="♪" disabled={!ready} onPress={() => start('name')} />
        <ExerciseTile label={t.exercises[findExercise]} guide={learning.practiceGuides[findExercise === 'find-all' ? 2 : 1]} symbol="◎" disabled={!ready} onPress={() => start(findExercise)} />
      </View>
      {ready && !playable && <Text style={styles.error}>{t.emptyRange}</Text>}
      <ExerciseTile label={chordPracticeTranslations[settings.language].title} symbol="⇄" compact disabled={!ready}
        onPress={() => open('chord-practice')} />
      <ExerciseTile label={routeText.title} symbol={totalStars ? '★' : '☆'}
        guide={totalStars ? routeText.stars(totalStars, fretboardRoutes.length * 3) : routeText.routeCount(fretboardRoutes.length)}
        compact accented disabled={!ready}
        onPress={() => open('fretboard-route')} />
    </View>
    <Text accessibilityRole="header" style={styles.section}>{t.toolSection}</Text>
    <View style={[styles.tiles, stackExercises && styles.stackedTiles]}>
      {tools.slice(0, 2).map(tool => <MotionPressable key={tool.page} accessibilityRole="button"
        onPress={() => open(tool.page)} style={({ pressed }) => [styles.quickTool, pressed && styles.dim]}>
        <View style={styles.toolIconBox}><Text accessible={false} style={styles.toolIcon}>{tool.icon}</Text></View>
        <Text style={styles.toolLabel}>{tool.label}</Text>
      </MotionPressable>)}
    </View>
    <View style={styles.toolCard}>
      {tools.slice(2).map((tool, index) => <MotionPressable key={tool.page} accessibilityRole="button" accessibilityState={{ disabled: !!tool.disabled }}
        disabled={tool.disabled} onPress={() => open(tool.page)} style={({ pressed }) => [styles.toolRow, index > 0 && styles.separator, (pressed || tool.disabled) && styles.dim]}>
        <View style={styles.toolIconBox}><Text accessible={false} style={styles.toolIcon}>{tool.icon}</Text></View>
        <Text style={styles.toolLabel}>{tool.label}</Text>
        <Text accessible={false} style={styles.chevron}>›</Text>
      </MotionPressable>)}
    </View>
  </>;
}

const roadPoints = [
  [7, 5], [10, 3.8], [13.5, 3.5], [17, 4.2], [19, 6], [19.2, 8.2], [17.8, 10.1], [15.1, 11.6],
  [11, 13.1], [8, 14.5], [6.5, 16.3], [6.6, 18.5], [8.5, 20.4], [11.8, 21.3], [15.4, 21.1], [19, 19.7],
];
const roadSegments = roadPoints.slice(1).map(([x, y], index) => {
  const [previousX, previousY] = roadPoints[index];
  const dx = x - previousX;
  const dy = y - previousY;
  return { x: (x + previousX) / 2, y: (y + previousY) / 2, length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
});

function LearningPathIcon({ color, surfaceColor }: { color: string; surfaceColor: string }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={roadStyles.icon}>
    {[{ width: 5, color }, { width: 2, color: surfaceColor }].map(stroke =>
      roadSegments.map(({ x, y, length, angle }, index) => {
        const segmentWidth = length + stroke.width;
        return <View key={`${stroke.width}-${index}`} style={[roadStyles.segment, {
          backgroundColor: stroke.color, width: segmentWidth, height: stroke.width, borderRadius: stroke.width / 2,
          left: x - segmentWidth / 2, top: y - stroke.width / 2,
          transform: [{ rotate: `${angle}rad` }],
        }]} />;
      })
    )}
  </View>;
}

const roadStyles = StyleSheet.create({
  icon: { width: 26, height: 26 },
  segment: { position: 'absolute' },
});

export function PracticeTabs({ active, language, ready, onSelect }: {
  active: Tab; language: Settings['language']; ready: boolean; onSelect: (page: Tab) => void;
}) {
  const styles = useStyles();
  const t = translations[language];
  const { palette } = useTheme();
  const tabs: { page: Tab; icon: PracticeTabIconName; label: string }[] = [
    { page: 'home', icon: 'practice', label: t.practiceTitle },
    { page: 'theory-hub', icon: 'theory', label: t.theoryShort },
    { page: 'history', icon: 'progress', label: t.progressTab },
    { page: 'settings', icon: 'settings', label: t.settings },
  ];
  return <View style={styles.tabs}>
    {tabs.map(tab => {
      const selected = active === tab.page;
      const disabled = (tab.page === 'settings' || tab.page === 'theory-hub') && !ready;
      return <MotionPressable key={tab.page} accessibilityRole="tab" accessibilityState={{ selected, disabled }}
        disabled={disabled} onPress={() => onSelect(tab.page)} style={({ pressed }) => [styles.tab, (pressed || disabled) && styles.dim]}>
        <View style={[styles.tabIcon, selected && styles.activeTabIcon]}>
          <PracticeTabIcon name={tab.icon} color={selected ? palette.accent : palette.secondary} />
        </View>
        <Text style={[styles.tabLabel, selected && styles.activeTabText]}>{tab.label}</Text>
      </MotionPressable>;
    })}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  appHeading: { alignSelf: 'center', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: space.md },
  appIcon: { width: 36, height: 36, borderRadius: radius.sm },
  holidayHat: { position: 'absolute', top: -6, right: -5, width: 20, height: 18, transform: [{ rotate: '24deg' }] },
  hatCrown: { position: 'absolute', bottom: 3, left: 2, width: 0, height: 0, borderLeftWidth: 8,
    borderRightWidth: 8, borderBottomWidth: 12, borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderBottomColor: '#CA3439' },
  hatBrim: { position: 'absolute', bottom: 0, left: 1, width: 18, height: 4, borderRadius: 2, backgroundColor: '#FFF4E7' },
  hatPom: { position: 'absolute', top: 0, left: 7.5, width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#FFF4E7' },
  title: { ...type.heading, color: palette.ink, flexShrink: 1, textAlign: 'center' },
  pathCard: { backgroundColor: palette.brand, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  pathHeading: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pathTitle: { ...type.heading, flex: 1, color: palette.onBrand },
  pathText: { ...type.body, color: palette.onBrand },
  pathProgress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pathTrack: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.24)', overflow: 'hidden' },
  pathFill: { height: '100%', backgroundColor: palette.onBrand },
  pathProgressCount: { ...type.caption, ...type.numbers, color: palette.onBrand, flexShrink: 0 },
  pathChevron: { color: palette.onBrand },
  practiceBlock: { gap: space.sm },
  section: { color: palette.secondary, ...type.caption, fontWeight: '600', marginTop: space.sm, letterSpacing: 0.7 },
  tiles: { flexDirection: 'row', gap: space.sm, alignItems: 'stretch' },
  stackedTiles: { flexDirection: 'column' },
  tile: { flexGrow: 1, flexBasis: 0, minWidth: 0, backgroundColor: palette.tint, borderRadius: radius.md,
    minHeight: 66, padding: space.md, gap: space.xs },
  compactTile: { flexGrow: 0, flexBasis: 'auto', flexDirection: 'row', alignItems: 'center', minHeight: 50,
    gap: space.sm, paddingVertical: space.sm, backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  tileIcon: { color: palette.accent, fontSize: 22, fontWeight: '600' },
  tileCopy: { flex: 1, gap: space.xs },
  tileHeading: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  tileLabel: { color: palette.ink, ...type.body, flexShrink: 1, fontWeight: '600' },
  tileGuide: { color: palette.secondary, ...type.caption },
  star: { color: palette.warning },
  quickTool: { flexGrow: 1, flexBasis: 0, minWidth: 0, minHeight: 56, flexDirection: 'row', alignItems: 'center',
    gap: space.sm, padding: space.sm, borderRadius: radius.md, backgroundColor: palette.tint },
  dim: { opacity: 0.58 },
  error: { color: palette.error },
  toolCard: { backgroundColor: palette.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border, paddingHorizontal: space.md },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 50, paddingVertical: space.xs },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  toolIconBox: { width: 34, height: 34, borderRadius: radius.sm, backgroundColor: palette.tint, alignItems: 'center', justifyContent: 'center' },
  toolIcon: { color: palette.accent, fontSize: 24, fontWeight: '600' },
  toolLabel: { flex: 1, ...type.body, color: palette.ink },
  chevron: { color: palette.secondary, fontSize: 24 },
  tabs: { flexDirection: 'row', backgroundColor: palette.surface, borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.border, paddingHorizontal: space.sm, paddingVertical: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 2, minHeight: 50, justifyContent: 'center', paddingHorizontal: 2 },
  tabIcon: { width: 52, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, overflow: 'hidden' },
  activeTabIcon: { backgroundColor: palette.tint, borderRadius: 15 },
  tabLabel: { fontSize: 11, color: palette.secondary, textAlign: 'center' },
  activeTabText: { color: palette.accent, fontWeight: '700' },
}));
