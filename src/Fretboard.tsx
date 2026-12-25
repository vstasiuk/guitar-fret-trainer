import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';

import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { matchesFindPosition, naturalNotes, noteColor, noteLabel, positionAt, positionKey, samePosition, showNoteNames, strings } from './music';
import type { Position, Settings } from './music';
import type { KnowledgeStatus, PositionKnowledge } from './practiceHistory';
import { compactFretboard, fretboardLayout, fretLabelWidth } from './fretboardLayout';
import { radius } from './design';
import { themedStyles } from './theme';
import { translations } from './translations';

const markers = [3, 5, 7, 9, 12];
export const knowledgeSymbols = { unseen: '·', review: '!', known: '✓' } satisfies Record<KnowledgeStatus, string>;

type Props = {
  settings: Settings;
  map?: boolean;
  wide?: boolean;
  compact?: boolean;
  hideInactiveStrings?: boolean;
  hideStringNames?: boolean;
  example?: readonly Position[];
  target?: Position;
  reference?: Position;
  tapped?: Position;
  solution?: Position;
  showSolutionLabel?: boolean;
  found?: readonly Position[];
  knowledge?: ReadonlyMap<string, PositionKnowledge>;
  focusFret?: number;
  labelFor?: (position: Position) => string;
  colorFor?: (position: Position) => string | undefined;
  onSelect?: (position: Position) => void;
};

export function Fretboard({ settings, map, wide, compact = false, hideInactiveStrings, hideStringNames, example, target, reference, tapped, solution, showSolutionLabel = true, found, knowledge, focusFret, labelFor, colorFor, onSelect }: Props) {
  const styles = useStyles();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const first = map ? 0 : settings.first;
  const last = map ? 12 : settings.last;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const count = last - first + 1;
  const { columnWidth, openWidth, rowHeight } = fretboardLayout(size.width, size.height, count, first === 0, compact);
  const widthDifference = columnWidth - openWidth;
  const canScroll = columnWidth * count - widthDifference > size.width - fretLabelWidth + 0.5;
  const rowSize = { height: wide ? rowHeight : 44 };
  const headerHeight = compact ? compactFretboard.header : 22;
  const compactIndex = wide ? { height: headerHeight, lineHeight: headerHeight } : undefined;
  const compactFooter = wide ? { height: compact ? compactFretboard.footer : 18 } : undefined;
  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const text = translations[settings.language];
  const visibleStrings = hideInactiveStrings ? strings.filter(string => settings.strings.includes(string.number)) : strings;

  useEffect(() => {
    const leadingColumns = focusFret !== undefined ? Math.max(0, focusFret - first)
      : target ? Math.max(0, target.fret - first - 2) : 0;
    const offset = leadingColumns > 0 ? leadingColumns * columnWidth - widthDifference : 0;
    scroll.current?.scrollTo({ x: offset, animated: false });
  }, [first, target, focusFret, columnWidth, widthDifference]);

  return (
    <View style={[styles.board, wide && { flex: 1 }]} onLayout={({ nativeEvent: { layout } }) => setSize(old => old.width === layout.width && old.height === layout.height ? old : { width: layout.width, height: layout.height })}>
      <View style={styles.labels}>
        <Text style={[styles.index, compactIndex]}>{text.fret}</Text>
        {visibleStrings.map((string) => (
          <View key={string.number} style={[styles.label, rowSize, target?.string === string.number && styles.targetAxis]}>
            <Text style={[styles.labelNumber, target?.string === string.number && styles.targetAxisText]}>{string.number}</Text>
            {!hideStringNames && <Text style={styles.labelText}>{string.name}</Text>}
          </View>
        ))}
        <View style={[styles.footer, compactFooter]} />
      </View>
      <ScrollView horizontal ref={scroll} showsHorizontalScrollIndicator={canScroll} scrollEnabled={canScroll} persistentScrollbar={canScroll}>
        {Array.from({ length: count }, (_, index) => first + index).map((fret) => (
          <View key={fret} style={{ width: fret === 0 ? openWidth : columnWidth }}>
            <Text style={[styles.index, compactIndex, target?.fret === fret && styles.targetAxis, target?.fret === fret && styles.targetAxisText]}>{fret}</Text>
            {visibleStrings.map((string) => {
              const position = positionAt(string.number, fret);
              const noteAllowed = settings.mode === 'advanced' || naturalNotes.includes(position.note);
              const enabled = (map || settings.strings.includes(string.number)) && (!knowledge || noteAllowed);
              const knowledgeStatus = knowledge && enabled ? knowledge.get(positionKey(position))?.status ?? 'unseen' : undefined;
              const highlighted = target && samePosition(target, position);
              const referenceNote = reference && samePosition(reference, position);
              const selected = tapped && samePosition(tapped, position);
              const correct = enabled && (
                found?.some((item) => samePosition(item, position)) || (solution && (
                  target ? samePosition(solution, position) : matchesFindPosition(solution, position, 'find', settings.noteDisplay)
                ))
              );
              const exampleNote = example?.some((item) => samePosition(item, position));
              const showNote = exampleNote || (correct && showSolutionLabel) || referenceNote || (map && noteAllowed);
              const matchingMapNote = map && showNote && tapped?.pitch === position.pitch;
              const label = (showNote && labelFor?.(position)) || noteLabel(position.note, notation);
              const color = showNote ? colorFor?.(position) ?? (settings.noteColors ? noteColor(position.note) : undefined) : undefined;
              const wrong = selected && !example && !map && !correct;
              const content = (
                <>
                  <View style={[styles.wire, { height: 1 + string.number * 0.3 }]} />
                  {knowledgeStatus ? (
                    <View style={[styles.dot, knowledgeStatus === 'known' && styles.correct,
                      knowledgeStatus === 'unseen' && styles.knowledgeUnseen]}>
                      <Text style={[styles.note, knowledgeStatus === 'known' && styles.correctNote,
                        knowledgeStatus === 'review' && styles.knowledgeReviewNote]}>{knowledgeSymbols[knowledgeStatus]}</Text>
                    </View>
                  ) : (highlighted || selected || correct || showNote) && (
                    <View style={[
                      styles.dot,
                      (highlighted || referenceNote) && styles.target,
                      highlighted && !showNote && styles.questionTarget,
                      highlighted && !showNote && compact && styles.compactQuestionTarget,
                      wrong && styles.wrong,
                      correct && styles.correct,
                      color && { backgroundColor: color },
                      referenceNote && colorFor && styles.referenceOutline,
                      matchingMapNote && styles.mapMatchDot,
                    ]}>
                      <Text style={[styles.note, referenceNote && !settings.noteColors && styles.targetNote,
                        highlighted && !showNote && compact && styles.compactQuestionText,
                        wrong && styles.wrongNote, correct && styles.correctNote, color && styles.coloredNote,
                        matchingMapNote && styles.mapMatchNote]}>
                        {showNote ? label : correct ? '✓' : highlighted ? '?' : '×'}
                      </Text>
                    </View>
                  )}
                </>
              );
              const cell = [styles.cell, rowSize, fret === 0 && styles.open, !enabled && styles.inactive,
                (map || exampleNote || knowledge) && selected && styles.mapSelected];
              const description = text.fretPosition(string.number, fret);
              const spokenLabel = showNoteNames(label, settings.language);
              if (onSelect && enabled && (!(map || example) || showNote)) {
                return (
                  <Pressable
                    key={string.number}
                    accessibilityRole="button"
                    accessibilityLabel={knowledgeStatus ? `${description}, ${text.knowledgeStatus[knowledgeStatus]}`
                      : showNote ? `${description}, ${spokenLabel}` : description}
                    accessibilityState={map || example || knowledge ? { selected: Boolean(selected) }
                      : found ? { selected: Boolean(correct) } : undefined}
                    style={({ pressed }) => [...cell, pressed && styles.pressed]}
                    onPress={() => onSelect(position)}
                  >
                    {content}
                  </Pressable>
                );
              }

              return (
                <View
                  key={string.number}
                  style={cell}
                  accessible={Boolean(highlighted || showNote)}
                  accessibilityLabel={showNote ? `${description}, ${spokenLabel}` : description}
                >
                  {content}
                </View>
              );
            })}
            <View style={[styles.footer, compactFooter]}>
              {markers.includes(fret) && <Text style={styles.marker}>{fret === 12 ? '••' : '•'}</Text>}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  board: { flexDirection: 'row', backgroundColor: palette.surface, borderRadius: radius.lg, overflow: 'hidden' },
  labels: { width: fretLabelWidth, backgroundColor: palette.tint },
  index: { height: 33, color: palette.secondary, textAlign: 'center', textAlignVertical: 'center', lineHeight: 33, fontSize: 12 },
  label: { height: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 },
  labelNumber: { color: palette.secondary, fontSize: 10 },
  labelText: { color: palette.ink, fontWeight: '600' },
  cell: {
    height: 44, justifyContent: 'center', alignItems: 'center',
    borderRightWidth: 1, borderColor: palette.border, backgroundColor: palette.surface,
  },
  open: { backgroundColor: palette.tint, borderRightWidth: 3, borderColor: palette.secondary },
  inactive: { opacity: 0.35 },
  mapSelected: { backgroundColor: palette.track },
  mapMatchDot: { backgroundColor: palette.accent },
  mapMatchNote: { color: palette.onAccent },
  pressed: { backgroundColor: palette.tint },
  wire: { position: 'absolute', width: '100%', backgroundColor: palette.secondary },
  dot: { minWidth: 25, borderRadius: 13, paddingHorizontal: 3, paddingVertical: 4, backgroundColor: palette.warningSurface },
  target: { backgroundColor: palette.gold },
  referenceOutline: { borderColor: palette.gold, borderWidth: 2 },
  targetAxis: { backgroundColor: palette.track },
  targetAxisText: { color: palette.ink, fontWeight: '700' },
  questionTarget: { backgroundColor: palette.tint, borderColor: palette.accent, borderWidth: 2, paddingVertical: 2 },
  compactQuestionTarget: { paddingVertical: 0, minWidth: 21 },
  compactQuestionText: { fontSize: 11, lineHeight: 15, includeFontPadding: false },
  wrong: { backgroundColor: palette.error },
  correct: { backgroundColor: palette.accent },
  note: { textAlign: 'center', fontWeight: '700', fontSize: 12, color: palette.ink },
  targetNote: { color: '#14271D' },
  wrongNote: { color: palette.onError },
  correctNote: { color: palette.onAccent },
  knowledgeUnseen: { backgroundColor: palette.tint },
  knowledgeReviewNote: { color: palette.warning },
  coloredNote: { color: '#FFFFFF' },
  footer: { height: 28, alignItems: 'center' },
  marker: { color: palette.warning, fontSize: 16 },
}));
