import { Image, StyleSheet, Text, View } from 'react-native';

import { clefExamples, clefTheoryText } from './clefTheory';
import { themedStyles, useTheme } from './theme';
import { measureRows, staffPlacement, writtenDuration } from './staff';
import type { Meter } from './metronome';
import { showNoteNames } from './music';
import { expandedLabels } from './expandedTheory';
import type { Language, Position } from './music';

const staffLines = [0, 2, 4, 6, 8];
const halfStep = 4;
const trebleClef = require('../assets/treble-clef.png');
const staffWidth = 84;
const noteCenter = 58;
const compactScale = 0.72;
const measureStaffGap = 7;

type Props = {
  placement: ReturnType<typeof staffPlacement>;
  label?: string;
  color?: string;
  compact?: boolean;
  range?: { lowest: number; highest: number };
};

export function StaffNote({ placement, label, color, compact, range }: Props) {
  const styles = useStyles();
  const { mode, palette } = useTheme();
  const noteColor = mode === 'dark' ? '#FFFFFF' : color ?? palette.ink;
  const scale = compact ? compactScale : 1;
  const top = Math.max(14, ((range?.highest ?? placement.step) - 8) * halfStep + 9);
  const height = top + 8 * halfStep + Math.max(24, -(range?.lowest ?? placement.step) * halfStep + 9);
  const stepTop = (step: number) => top + (8 - step) * halfStep;
  const noteTop = stepTop(placement.step);

  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      style={{ width: staffWidth * scale, height: height * scale }}
    >
      <View style={[styles.sheet, { height }, compact && styles.compact]}>
        {staffLines.map((step) => <View key={step} style={[styles.line, { top: stepTop(step) }]} />)}
        <Image accessible={false} source={trebleClef} style={[styles.clef, { top: top - 8 }]} />
        <Text accessible={false} importantForAccessibility="no" allowFontScaling={false}
          style={[styles.octave, { top: top + 44 }]}>8</Text>
        {placement.ledgerLines.map((step) => (
          <View key={step} style={[styles.line, styles.ledger, { top: stepTop(step) }]} />
        ))}
        {placement.accidental && (
          <Text allowFontScaling={false} style={[styles.accidental, { top: noteTop - 10, color: mode === 'dark' ? noteColor : palette.ink }]}>
            {placement.accidental}
          </Text>
        )}
        <View style={[styles.note, { top: noteTop - 4, borderColor: noteColor }]} />
      </View>
    </View>
  );
}

const clefGlyphs = {
  treble: { source: trebleClef, width: 24, height: 52, anchor: 32 },
  bass: { source: require('../assets/bass-clef.png'), width: 30, height: 28, anchor: 8 },
  c: { source: require('../assets/c-clef.png'), width: 28, height: 34, anchor: 17 },
};

export function StaffClefExamples({ language }: { language: Language }) {
  const styles = useStyles();
  const text = clefTheoryText[language];

  return <View style={styles.clefExamples}>
    {clefExamples.map(({ glyph, line }, index) => {
      const { source, width, height, anchor } = clefGlyphs[glyph];
      const name = text.names[index];
      const pitch = text.pitches[glyph];
      const reference = text.line(line);
      const referenceTop = 16 + (5 - line) * halfStep * 2;
      return <View key={name} style={styles.clefExample} accessible accessibilityRole="image"
        accessibilityLabel={`${name}. ${pitch}, ${reference}.`}>
        <Text style={styles.clefName}>{name}</Text>
        <View style={styles.clefStaff}>
          {staffLines.map(step => {
            const top = 16 + (8 - step) * halfStep;
            return <View key={step} style={[styles.clefLine, { top }, top === referenceTop && styles.clefReferenceLine]} />;
          })}
          <Image accessible={false} source={source} resizeMode="stretch"
            style={[styles.clef, { width, height, top: referenceTop - anchor }]} />
          <View style={[styles.clefReferenceNote, { top: referenceTop - 4 }]} />
        </View>
        <Text style={styles.clefCaption}>{pitch} · {reference}</Text>
      </View>;
    })}
  </View>;
}

type StaffEvent = {
  position: Position | null;
  beats: number;
  caption?: string;
  marked?: boolean;
  joinNext?: 'beam' | 'tie';
};

const restGlyphs = [
  require('../assets/quarter-rest.png'),
  require('../assets/eighth-rest.png'),
  require('../assets/sixteenth-rest.png'),
];
const flagOffsets = [0, 6];
const beamOffsets = [0, 5];
const noteFlag = require('../assets/note-flag.png');
const noteTie = require('../assets/note-tie.png');
const restGlyphHeights = [26, 17, 23];

export function StaffMeasures({ notes, meter, activeIndex, language, referenceLabel, spelling = 'sharp' }: {
  notes: readonly StaffEvent[]; meter: Meter; activeIndex?: number; language: Language; referenceLabel?: string;
  spelling?: 'sharp' | 'flat';
}) {
  const styles = useStyles();
  const { mode, palette } = useTheme();
  const events = notes.map(event => ({
    ...event,
    placement: event.position ? staffPlacement(event.position.pitch, spelling) : null,
  }));
  const lowest = Math.min(0, ...events.map(event => event.placement?.step ?? 0));
  const highest = Math.max(8, ...events.map(event => event.placement?.step ?? 8));
  const top = Math.max(20, (highest - 8) * measureStaffGap / 2 + 20);
  const height = top + 4 * measureStaffGap + Math.max(30, -lowest * measureStaffGap / 2 + 12);
  const stepTop = (step: number) => top + (8 - step) * measureStaffGap / 2;
  const noteInk = mode === 'dark' ? '#FFFFFF' : palette.ink;
  const [meterTop, meterBottom] = meter.split('/');
  const rows = referenceLabel ? [[events.map((note, index) => ({ note, index }))]] : measureRows(events, meter);
  const restLabel = expandedLabels[language].rest;

  return <View style={styles.systems}>
    {rows.map((row, rowIndex) => {
      const showMeter = rowIndex === 0 && !referenceLabel;
      const left = showMeter ? 49 : 34;
      const rowLabel = row.map(measure => measure.map(({ note }) => {
        const symbol = note.placement ? showNoteNames(note.placement.label, language) : restLabel;
        return note.caption ? `${note.caption}: ${symbol}` : symbol;
      }).join(', ')).join(' | ');
      return <View key={rowIndex} style={styles.measureSheet} accessibilityRole="image" accessible
        accessibilityLabel={referenceLabel ?? rowLabel}>
        <View style={{ height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {staffLines.map(step => <View key={step} style={[styles.measureLine, { top: stepTop(step) }]} />)}
          <Image accessible={false} source={trebleClef} style={[styles.measureClef, { top: top - 8 }]} />
          <Text allowFontScaling={false} style={[styles.measureOctave, { top: top + 39 }]}>8</Text>
          {showMeter && <View style={[styles.meterMark, { top }]}>
            <Text allowFontScaling={false} style={styles.meterNumber}>{meterTop}</Text>
            <Text allowFontScaling={false} style={styles.meterNumber}>{meterBottom}</Text>
          </View>}
          <View style={[styles.measureColumns, { left }]}>
            {row.map(measure => <View key={measure[0].index} style={styles.measure}>
              {measure.map(({ note, index }, column) => {
                const { placement } = note;
                const y = stepTop(placement?.step ?? 4);
                const down = (placement?.step ?? 0) >= 4;
                const duration = writtenDuration(note.beats, meter);
                const beam = note.joinNext === 'beam';
                const showFlags = !beam && measure[column - 1]?.note.joinNext !== 'beam';
                return <View key={index} style={styles.measureColumn}>
                  {(index === activeIndex || note.marked) && <View style={[styles.measureActive,
                    { top: placement ? y - 10 : y - 15 }, !placement && styles.restActive,
                    index === activeIndex && styles.measureActiveBorder]} />}
                  {placement ? <>
                    {placement.ledgerLines.map(step => <View key={step} style={[styles.measureLedger, { top: stepTop(step) }]} />)}
                    {placement.accidental && <Text allowFontScaling={false} style={[styles.measureAccidental, { top: y - 8, color: noteInk }]}>{placement.accidental}</Text>}
                    <View style={[styles.measureHead, !duration.stem && styles.wholeHead,
                      { top: y - 3, borderColor: noteInk, backgroundColor: duration.hollow ? palette.surface : noteInk }]} />
                    {duration.stem && <View style={[styles.measureStem, down && styles.measureStemDown,
                      { top: y - (down ? 0 : 16), backgroundColor: noteInk }]} />}
                    {(beam ? beamOffsets : flagOffsets).slice(0, duration.flags).map(offset => {
                      if (beam) return <View key={offset} style={[styles.measureBeam, {
                        top: y + (down ? 15 - offset : -16 + offset), marginLeft: down ? -4 : 4, backgroundColor: noteInk,
                      }]} />;
                      return showFlags && <Image key={offset} source={noteFlag} style={[styles.measureFlag, {
                        top: y + (down ? 7 - offset : -16 + offset), marginLeft: down ? -4 : 4, tintColor: noteInk,
                      }, down && styles.measureFlagDown]} />;
                    })}
                    {note.joinNext === 'tie' && <Image source={noteTie} resizeMode="stretch" style={[styles.measureTie, {
                      top: y + (down ? -13 : 5), tintColor: noteInk,
                    }, !down && styles.measureFlagDown]} />}
                  </> : duration.hollow
                    ? <View style={[styles.restBlock, { top: y - (duration.stem ? 3 : measureStaffGap), backgroundColor: noteInk }]} />
                    : <Image source={restGlyphs[duration.flags]} resizeMode="contain" style={[styles.restGlyph, {
                      top: y - 13, height: restGlyphHeights[duration.flags], tintColor: noteInk,
                    }]} />}
                  {duration.dotted && <View style={[styles.measureDot, { top: y - (placement && placement.step % 2 === 0 ? measureStaffGap / 2 + 1 : 2),
                    backgroundColor: noteInk }]} />}
                </View>;
              })}
              {!referenceLabel && <View style={[styles.barLine, { top, height: 4 * measureStaffGap }]} />}
            </View>)}
          </View>
        </View>
        {row.some(measure => measure.some(({ note }) => note.caption)) &&
          <View style={[styles.measureCaptions, { marginLeft: left }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {row.map(measure => <View key={measure[0].index} style={styles.measure}>
              {measure.map(({ note, index }) => <Text key={index} style={[styles.measureCaption,
                (index === activeIndex || note.marked) && styles.measureCaptionActive]}>{note.caption}</Text>)}
            </View>)}
          </View>}
      </View>;
    })}
  </View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  sheet: { width: staffWidth, backgroundColor: palette.surface, borderRadius: 6, position: 'relative' },
  compact: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top left', transform: [{ scale: compactScale }] },
  line: { position: 'absolute', height: 1, left: 4, width: staffWidth - 8, backgroundColor: palette.secondary },
  ledger: { left: noteCenter - 10, width: 20 },
  clef: { position: 'absolute', left: 8, width: 24, height: 52, tintColor: palette.ink },
  octave: {
    position: 'absolute', left: 8, width: 24, textAlign: 'center',
    color: palette.ink, fontSize: 10, lineHeight: 12, includeFontPadding: false,
  },
  accidental: {
    position: 'absolute', left: 35, width: 12, height: 20, textAlign: 'center',
    fontSize: 16, lineHeight: 20, includeFontPadding: false, color: palette.ink,
  },
  note: {
    position: 'absolute', left: noteCenter - 7, width: 14, height: 9,
    backgroundColor: palette.surface, borderRadius: 8, borderWidth: 2,
  },
  clefExamples: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  clefExample: { flexBasis: '46%', flexGrow: 1, minWidth: 136, padding: 8, gap: 4,
    borderRadius: 10, borderWidth: 1, borderColor: palette.border },
  clefName: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  clefStaff: { height: 64 },
  clefLine: { position: 'absolute', left: 2, right: 2, height: 1, backgroundColor: palette.secondary },
  clefReferenceLine: { height: 2, backgroundColor: palette.accent },
  clefReferenceNote: { position: 'absolute', left: '56%', width: 14, height: 9, borderRadius: 5,
    transform: [{ rotate: '-20deg' }], backgroundColor: palette.ink },
  clefCaption: { color: palette.secondary, fontSize: 13 },
  systems: { gap: 6 },
  measureSheet: { backgroundColor: palette.surface, borderRadius: 6, position: 'relative' },
  measureLine: { position: 'absolute', height: 1, left: 5, right: 5, backgroundColor: palette.secondary },
  measureClef: { position: 'absolute', left: 7, width: 21, height: 46, tintColor: palette.ink },
  measureOctave: { position: 'absolute', left: 7, width: 21, textAlign: 'center', color: palette.ink, fontSize: 10 },
  meterMark: { position: 'absolute', left: 27, width: 14 },
  meterNumber: { textAlign: 'center', fontSize: 14, lineHeight: measureStaffGap * 2, fontWeight: '700', color: palette.ink },
  measureColumns: { position: 'absolute', right: 5, top: 0, bottom: 0, flexDirection: 'row' },
  measure: { flex: 1, flexDirection: 'row', position: 'relative', paddingHorizontal: 3 },
  barLine: { position: 'absolute', right: 0, width: 1, backgroundColor: palette.secondary },
  measureColumn: { flex: 1, alignItems: 'center' },
  measureActive: { position: 'absolute', width: 17, height: 20, borderRadius: 9, backgroundColor: palette.tint },
  measureActiveBorder: { borderWidth: 1, borderColor: palette.accent },
  restActive: { height: 30 },
  measureCaptions: { flexDirection: 'row', marginRight: 5, paddingBottom: 8 },
  measureCaption: { flex: 1, textAlign: 'center', color: palette.secondary, fontSize: 14 },
  measureCaptionActive: { color: palette.accent, fontWeight: '700' },
  measureLedger: { position: 'absolute', width: 13, height: 1, backgroundColor: palette.secondary },
  measureHead: { position: 'absolute', width: 9, height: 6, borderWidth: 1, borderRadius: 4, transform: [{ rotate: '-20deg' }] },
  wholeHead: { width: 11, transform: [] },
  restBlock: { position: 'absolute', width: 10, height: 3 },
  restGlyph: { position: 'absolute', width: 14 },
  measureStem: { position: 'absolute', width: 1, height: 17, transform: [{ translateX: 4 }] },
  measureStemDown: { transform: [{ translateX: -4 }] },
  measureFlag: { position: 'absolute', left: '50%', width: 7, height: 10 },
  measureFlagDown: { transform: [{ scaleY: -1 }] },
  measureBeam: { position: 'absolute', left: '50%', width: '100%', height: 2.5 },
  measureTie: { position: 'absolute', left: '50%', width: '100%', height: 8 },
  measureDot: { position: 'absolute', width: 2, height: 2, borderRadius: 1, transform: [{ translateX: 10 }] },
  measureAccidental: { position: 'absolute', fontSize: 12, lineHeight: 16, transform: [{ translateX: -9 }] },
}));
