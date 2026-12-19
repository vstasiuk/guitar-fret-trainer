export const fretLabelWidth = 44;
const minColumnWidth = 44;
const openStringWidthRatio = 2 / 3;
export const compactFretboard = { header: 18, footer: 14, minRowHeight: 20 };
export const compactFretboardMinHeight = compactFretboard.header + compactFretboard.footer + 6 * compactFretboard.minRowHeight;

export function fretboardLayout(width: number, height: number, count: number, includesOpen = false, compact = false) {
  const available = width - fretLabelWidth;
  const narrowerOpen = includesOpen && count > 1;
  const frettedCount = count - 1;
  const columnWidth = Math.max(minColumnWidth, narrowerOpen
    ? Math.min(available / (frettedCount + openStringWidthRatio), (available - minColumnWidth) / frettedCount)
    : available / count);
  return {
    columnWidth,
    openWidth: narrowerOpen ? Math.max(minColumnWidth, columnWidth * openStringWidthRatio) : columnWidth,
    rowHeight: compact
      ? Math.max(compactFretboard.minRowHeight, Math.floor((height - compactFretboard.header - compactFretboard.footer) / 6))
      : Math.max(28, Math.floor((height - 40) / 6)),
  };
}

export function shouldSuggestLandscape(first: number, last: number) {
  // The open string (fret 0) is not a fret.
  return last - Math.max(1, first) + 1 > 5;
}

export function noteAnswerGrid(width: number, count: number, wide: boolean, minCardWidth: number, gap: number) {
  const preferredColumns = wide ? (count === 7 ? 7 : 6) : (count === 7 ? 4 : 3);
  const fittingColumns = Math.max(1, Math.min(preferredColumns, Math.floor((width + gap) / (minCardWidth + gap))));
  const columns = Math.ceil(count / Math.ceil(count / fittingColumns));
  return { columns, cardWidth: Math.max(0, Math.floor((width - (columns - 1) * gap) / columns)) };
}
