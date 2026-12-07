export const practiceChoiceGap = 4;

export function practiceChoiceLayout(width: number, fontScale: number, kind: 'strings' | 'frets') {
  const total = kind === 'strings' ? 6 : 13;
  const minWidth = Math.ceil((kind === 'strings' ? 48 : 40) * Math.max(1, fontScale));
  const capacity = Math.max(1, Math.floor((width + practiceChoiceGap) / (minWidth + practiceChoiceGap)));
  const columns = kind === 'strings'
    ? capacity >= 6 ? 6 : capacity >= 3 ? 3 : Math.min(2, capacity)
    : Math.min(7, capacity);
  const rowCount = Math.ceil(total / columns);
  const base = Math.floor(total / rowCount);
  const remainder = total % rowCount;
  const rows = Array.from({ length: rowCount }, (_, i) => base + Number(i < remainder));
  const maxColumns = Math.max(...rows);
  const cellWidth = width > 0
    ? Math.max(1, Math.floor((width - practiceChoiceGap * (maxColumns - 1)) / maxColumns))
    : minWidth;
  return { rows, cellWidth };
}
