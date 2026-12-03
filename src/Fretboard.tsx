import { useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';

import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { frets, matchesFindPosition, naturalNotes, noteColor, noteLabel, positionAt, samePosition, strings } from './music';
import type { Position, Settings } from './music';
import { translations } from './translations';

const cellWidth = 48;
const markers = [3, 5, 7, 9, 12];

type Props = {
  settings: Settings;
  map?: boolean;
  example?: readonly Position[];
  target?: Position;
  tapped?: Position;
  solution?: Position;
  found?: readonly Position[];
  onSelect?: (position: Position) => void;
};

export function Fretboard({ settings, map, example, target, tapped, solution, found, onSelect }: Props) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const first = map ? 0 : settings.first;
  const last = map ? 12 : settings.last;
  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const text = translations[settings.language];

  useEffect(() => {
    const offset = target ? Math.max(0, target.fret - first - 2) * cellWidth : 0;
    scroll.current?.scrollTo({ x: offset, animated: false });
  }, [first, target]);

  return (
    <View style={styles.board}>
      <View style={styles.labels}>
        <Text style={styles.index}>{text.fret}</Text>
        {strings.map((string) => (
          <View key={string.number} style={styles.label}>
            <Text style={styles.labelNumber}>{string.number}</Text>
            <Text style={styles.labelText}>{string.name}</Text>
          </View>
        ))}
        <View style={styles.footer} />
      </View>
      <ScrollView horizontal ref={scroll} showsHorizontalScrollIndicator persistentScrollbar>
        {frets.slice(first, last + 1).map((fret) => (
          <View key={fret} style={styles.column}>
            <Text style={styles.index}>{fret}</Text>
            {strings.map((string) => {
              const position = positionAt(string.number, fret);
              const enabled = map || settings.strings.includes(string.number);
              const highlighted = target && samePosition(target, position);
              const selected = tapped && samePosition(tapped, position);
              const correct = enabled && (
                found?.some((item) => samePosition(item, position)) || (solution && (
                  target ? samePosition(solution, position) : matchesFindPosition(solution, position, 'find', settings.noteDisplay)
                ))
              );
              const exampleNote = example?.some((item) => samePosition(item, position));
              const showNote = exampleNote || correct || (map && (
                settings.mode === 'advanced' || naturalNotes.includes(position.note)
              ));
              const label = noteLabel(position.note, notation);
              const color = showNote && settings.noteColors ? noteColor(position.note) : undefined;
              const content = (
                <>
                  <View style={[styles.wire, { height: 1 + string.number * 0.3 }]} />
                  {(highlighted || selected || showNote) && (
                    <View style={[
                      styles.dot,
                      highlighted && styles.target,
                      highlighted && !showNote && settings.noteColors && styles.neutralTarget,
                      selected && !example && !map && !correct && styles.wrong,
                      correct && styles.correct,
                      color && { backgroundColor: color },
                    ]}>
                      <Text style={[styles.note, ((selected && !map && !example) || correct || color) && styles.lightNote]}>
                        {showNote ? label : highlighted ? '?' : '×'}
                      </Text>
                    </View>
                  )}
                </>
              );
              const cell = [styles.cell, fret === 0 && styles.open, !enabled && styles.inactive,
                (map || exampleNote) && selected && styles.mapSelected];
              const description = text.fretPosition(string.number, fret);
              if (onSelect && enabled && (!(map || example) || showNote)) {
                return (
                  <Pressable
                    key={string.number}
                    accessibilityRole="button"
                    accessibilityLabel={showNote ? `${description}, ${label}` : description}
                    accessibilityState={map || example ? { selected: Boolean(selected) }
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
                  accessibilityLabel={showNote ? `${description}, ${label}` : description}
                >
                  {content}
                </View>
              );
            })}
            <View style={styles.footer}>
              {markers.includes(fret) && <Text style={styles.marker}>{fret === 12 ? '••' : '•'}</Text>}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', backgroundColor: '#212C25', borderRadius: 18, overflow: 'hidden' },
  labels: { width: 44, backgroundColor: '#18231D' },
  column: { width: cellWidth },
  index: { height: 33, color: '#C2CEBF', textAlign: 'center', textAlignVertical: 'center', lineHeight: 33, fontSize: 12 },
  label: { height: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 },
  labelNumber: { color: '#A7B8A7', fontSize: 10 },
  labelText: { color: '#F5F2E7', fontWeight: '700' },
  cell: {
    height: 44, justifyContent: 'center', alignItems: 'center',
    borderRightWidth: 1, borderColor: '#6D7B6A', backgroundColor: '#344337',
  },
  open: { backgroundColor: '#26342A', borderRightWidth: 3, borderColor: '#B9C4AE' },
  inactive: { opacity: 0.35 },
  mapSelected: { backgroundColor: '#63785D' },
  pressed: { backgroundColor: '#51654E' },
  wire: { position: 'absolute', width: '100%', backgroundColor: '#96A38C' },
  dot: { minWidth: 25, borderRadius: 13, paddingHorizontal: 3, paddingVertical: 4, backgroundColor: '#ECDEB6' },
  target: { backgroundColor: '#D59257' },
  neutralTarget: { backgroundColor: '#DDDCD4' },
  wrong: { backgroundColor: '#A94738' },
  correct: { backgroundColor: '#326F54' },
  note: { textAlign: 'center', fontWeight: '800', fontSize: 11, color: '#243127' },
  lightNote: { color: '#FFFFFF' },
  footer: { height: 28, alignItems: 'center' },
  marker: { color: '#D7AD73', fontSize: 16 },
});
