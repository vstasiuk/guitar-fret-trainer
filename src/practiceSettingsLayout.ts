export const practiceChoiceGap = 4;

export function practiceChoiceLayout(width: number, fontScale: number, kind: 'strings' | 'frets') {
  const total = kind === 'strings' ? 6 : 13;
  const minWidth = Math.ceil((kind === 'strings' ? 48 : 40) * Math.max(1, fontScale));
  const capacity = Math.max(1, Math.floor((width + practiceChoiceGap) / (minWidth + practiceChoiceGap)));
  const columns = kind === 'strings'
    ? capacity >= 6 ? 6 : capacity >= 3 ? 3 : Math.min(2, capacity)
    : Math.min(7, capacity);
  return balancedGridLayout(total, columns, width, practiceChoiceGap, minWidth);
}

export function chordChoiceLayout(width: number, fontScale: number, total: number, gap: number, kind: 'notes' | 'types') {
  const minWidth = Math.ceil((kind === 'types' ? 76 : 44) * Math.max(1, fontScale));
  const maxColumns = kind === 'types' ? 3 : 6;
  const columns = Math.max(1, Math.min(maxColumns, Math.floor((width + gap) / (minWidth + gap))));
  return balancedGridLayout(total, columns, width, gap, minWidth);
}

function balancedGridLayout(total: number, columns: number, width: number, gap: number, minWidth: number) {
  const rowCount = Math.ceil(total / columns);
  const base = Math.floor(total / rowCount);
  const remainder = total % rowCount;
  const rows = Array.from({ length: rowCount }, (_, i) => base + Number(i < remainder));
  const maxColumns = Math.max(...rows);
  const cellWidth = width > 0
    ? Math.max(1, Math.floor((width - gap * (maxColumns - 1)) / maxColumns))
    : minWidth;
  return { rows, cellWidth };
}
