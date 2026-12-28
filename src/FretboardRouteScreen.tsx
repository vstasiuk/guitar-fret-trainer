import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Fretboard } from './Fretboard';
import { fretboardRoutes, routeEarnedStar, routeFretSpan, suggestedFretboardRoute } from './fretboardRoutes';
import type { FretboardRoute } from './fretboardRoutes';
import { fretboardRouteText } from './fretboardRouteText';
import { loadFretboardRouteStars, saveFretboardRouteStar } from './fretboardRouteStorage';
import { PathButton } from './LearningPathButton';
import { MotionPressable } from './MotionPressable';
import { samePosition, showNoteNames, soundingNoteLabel, strings } from './music';
import type { Position, Settings } from './music';
import { radius, space, type } from './design';
import { themedStyles } from './theme';
import { translations } from './translations';

export function FretboardRouteScreen({ settings, routeIndex, onSelect, play }: {
  settings: Settings;
  routeIndex?: number;
  onSelect: (index?: number) => void;
  play: (pitch: number) => void;
}) {
  const styles = useStyles();
  const t = fretboardRouteText[settings.language];
  const [stars, setStars] = useState<string[]>([]);
  const [storageError, setStorageError] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    loadFretboardRouteStars()
      .then(saved => { if (mounted.current) setStars(saved); })
      .catch(() => { if (mounted.current) setStorageError(true); });
    return () => { mounted.current = false; };
  }, []);

  function award(id: string) {
    setStorageError(false);
    void saveFretboardRouteStar(id)
      .then(saved => { if (mounted.current) setStars(saved); })
      .catch(() => { if (mounted.current) setStorageError(true); });
  }

  const route = routeIndex === undefined ? undefined : fretboardRoutes[routeIndex];
  return <View style={styles.stack}>
    {storageError && <Text accessibilityLiveRegion="polite" style={styles.error}>
      {translations[settings.language].storageError}
    </Text>}
    {route && routeIndex !== undefined
      ? <RouteRound key={route.id} settings={settings} route={route} index={routeIndex} play={play}
        onAward={() => award(route.id)} onSelect={onSelect} />
      : <>
        <Text style={styles.body}>{t.intro}</Text>
        <Text style={styles.star}>{t.stars(stars.length, fretboardRoutes.length)}</Text>
        {fretboardRoutes.map((item, index) => {
          const earned = stars.includes(item.id);
          return <MotionPressable key={item.id} accessibilityRole="button"
            accessibilityLabel={earned ? `${t.route(index + 1)}, ${t.earned}` : t.route(index + 1)}
            onPress={() => onSelect(index)} style={styles.routeCard}>
            <Text style={styles.heading}>{t.route(index + 1)}</Text>
            <Text accessible={false} style={earned ? styles.star : styles.muted}>{earned ? '★' : '›'}</Text>
          </MotionPressable>;
        })}
      </>}
  </View>;
}

function RouteRound({ settings, route, index, play, onAward, onSelect }: {
  settings: Settings;
  route: FretboardRoute;
  index: number;
  play: (pitch: number) => void;
  onAward: () => void;
  onSelect: (index?: number) => void;
}) {
  const styles = useStyles();
  const t = fretboardRouteText[settings.language];
  const common = translations[settings.language];
  const [path, setPath] = useState<Position[]>([]);
  const currentPath = useRef<Position[]>([]);
  const [mistake, setMistake] = useState<Position>();
  const [suggested, setSuggested] = useState(false);
  const currentPitch = route.pitches[path.length];
  const complete = path.length === route.pitches.length;
  const solution = useMemo(() => suggestedFretboardRoute(route), [route]);
  const reviewed = suggested ? solution : path;
  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const boardSettings: Settings = { ...settings, notation, first: 0, last: 12, strings: strings.map(string => string.number) };
  const noteName = (pitch: number) => showNoteNames(soundingNoteLabel(pitch, notation), settings.language);

  function select(position: Position) {
    const pitch = route.pitches[currentPath.current.length];
    if (pitch === undefined) return;
    play(position.pitch);
    if (position.pitch !== pitch) {
      setMistake(position);
      return;
    }

    const updated = [...currentPath.current, position];
    currentPath.current = updated;
    setPath(updated);
    setMistake(undefined);
    if (routeEarnedStar(route, updated)) onAward();
  }

  function replay() {
    currentPath.current = [];
    setPath([]);
    setMistake(undefined);
    setSuggested(false);
  }

  return <View style={styles.stack}>
    <Text accessibilityRole="header" style={styles.heading}>{t.route(index + 1)}</Text>
    <Text style={styles.body}>{t.goal(route.maxFrets)}</Text>
    <View style={styles.steps}>
      {route.pitches.map((pitch, step) => <View key={step} style={[styles.step,
        step === path.length && styles.currentStep, step < path.length && styles.doneStep]}>
        <Text style={[styles.stepText, step === path.length && styles.currentText]}>
          {step < path.length ? '✓ ' : ''}{noteName(pitch)}
        </Text>
      </View>)}
    </View>

    {complete ? <>
      <Text accessibilityLiveRegion="polite" style={styles.heading}>
        {routeEarnedStar(route, path) ? t.earned : t.finished}
      </Text>
      <View style={styles.steps}>
        <RouteChoice label={t.yours} selected={!suggested} onPress={() => setSuggested(false)} />
        <RouteChoice label={t.suggested} selected={suggested} onPress={() => setSuggested(true)} />
      </View>
      <Text style={styles.muted}>{t.span(routeFretSpan(reviewed))}</Text>
      <Fretboard settings={boardSettings} example={reviewed}
        labelFor={position => reviewed.flatMap((item, step) => samePosition(item, position) ? [step + 1] : []).join('·')} />
      <View style={styles.steps}>
        {reviewed.map((position, step) => <Text key={step} style={styles.position}>
          {step + 1}. {common.fretPosition(position.string, position.fret)}
        </Text>)}
      </View>
      {index + 1 < fretboardRoutes.length && <PathButton onPress={() => onSelect(index + 1)}>{t.next}</PathButton>}
      <PathButton secondary onPress={replay}>{t.replay}</PathButton>
      <PathButton secondary onPress={() => onSelect()}>{t.routes}</PathButton>
    </> : <>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.heading}>
        {t.target} {noteName(currentPitch)}
      </Text>
      <Fretboard settings={boardSettings} found={path} tapped={mistake} onSelect={select} />
      {!!mistake && <Text accessibilityLiveRegion="polite" style={styles.error}>{t.wrong}</Text>}
    </>}
  </View>;
}

function RouteChoice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const styles = useStyles();
  return <MotionPressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[styles.step, styles.switch, selected && styles.currentStep]}>
    <Text style={[styles.stepText, selected && styles.currentText]}>{label}</Text>
  </MotionPressable>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  stack: { gap: space.md },
  body: { ...type.body, color: palette.ink },
  muted: { ...type.caption, color: palette.secondary },
  heading: { ...type.heading, color: palette.ink },
  error: { ...type.body, color: palette.error },
  star: { ...type.body, color: palette.warning, fontWeight: '700' },
  routeCard: { minHeight: 54, padding: space.md, borderRadius: radius.md, backgroundColor: palette.surface,
    borderWidth: 1, borderColor: palette.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  step: { borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface,
    paddingVertical: space.xs, paddingHorizontal: space.sm, borderRadius: radius.sm },
  switch: { minHeight: 44, justifyContent: 'center' },
  position: { ...type.caption, color: palette.secondary, padding: space.xs },
  stepText: { ...type.caption, color: palette.ink, fontWeight: '700' },
  currentStep: { backgroundColor: palette.accent, borderColor: palette.accent },
  currentText: { color: palette.onAccent },
  doneStep: { backgroundColor: palette.tint },
}));
