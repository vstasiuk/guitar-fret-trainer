export const fretLabelWidth = 44;
const minColumnWidth = 44;
const openStringWidthRatio = 2 / 3;

export function fretboardLayout(width: number, height: number, count: number, includesOpen = false) {
  const available = width - fretLabelWidth;
  const narrowerOpen = includesOpen && count > 1;
  const frettedCount = count - 1;
  const columnWidth = Math.max(minColumnWidth, narrowerOpen
    ? Math.min(available / (frettedCount + openStringWidthRatio), (available - minColumnWidth) / frettedCount)
    : available / count);
  return {
    columnWidth,
    openWidth: narrowerOpen ? Math.max(minColumnWidth, columnWidth * openStringWidthRatio) : columnWidth,
    rowHeight: Math.max(28, Math.floor((height - 40) / 6)),
  };
}

export function shouldSuggestLandscape(first: number, last: number) {
  // The open string (fret 0) is not a fret.
  return last - Math.max(1, first) + 1 > 5;
}

export function compactNoteRow(width: number, fontScale: number) {
  return width >= 7 * 40 + 6 * 4 && fontScale <= 1.2;
}

export function localizedNoteColumns(width: number, fontScale: number, gap: number) {
  const minWidth = Math.ceil(88 * Math.max(1, fontScale));
  return Math.max(1, Math.min(3, Math.floor((width + gap) / (minWidth + gap))));
}
