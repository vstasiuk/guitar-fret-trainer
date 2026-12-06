// Keep cells readable on smaller screens; the board remains horizontally scrollable.
export function fretboardLayout(width: number, height: number, count: number) {
  return {
    columnWidth: Math.floor(fretColumnWidth(width, count)),
    rowHeight: Math.max(28, Math.floor((height - 40) / 6)),
  };
}

export function shouldSuggestLandscape(first: number, last: number) {
  // The open string (fret 0) is not a fret.
  return last - Math.max(1, first) + 1 > 5;
}

// Retain a touchable cell width and fill the available space whenever the range fits.
export function fretColumnWidth(width: number, count: number, minWidth = 44) {
  return Math.max(minWidth, (width - 44) / Math.max(1, count));
}

export function compactNoteRow(width: number, fontScale: number) {
  return width >= 7 * 40 + 6 * 4 && fontScale <= 1.2;
}
