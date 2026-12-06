// Keep cells readable on smaller screens; the board remains horizontally scrollable.
export function fretboardLayout(width: number, height: number, count: number) {
  return {
    columnWidth: Math.max(44, Math.floor((width - 44) / Math.max(1, count))),
    rowHeight: Math.max(28, Math.floor((height - 40) / 6)),
  };
}

export function shouldSuggestLandscape(first: number, last: number) {
  // The open string (fret 0) is not a fret.
  return last - Math.max(1, first) + 1 > 5;
}
