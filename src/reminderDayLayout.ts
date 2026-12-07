const weekdays = [1, 2, 3, 4, 5];
const weekend = [6, 0];

export const reminderDayGap = 4;

// Reserve room for three-letter day labels and larger accessibility fonts.
// Keep Saturday and Sunday together rather than orphaning Sunday.
export function reminderDayLayout(width: number, fontScale: number) {
  const minWidth = Math.max(40, Math.ceil(38 * fontScale));
  const singleRow = width >= minWidth * 7 + reminderDayGap * 6;
  const count = singleRow ? 7 : 5;
  const dayWidth = Math.max(minWidth, Math.floor((width - reminderDayGap * (count - 1)) / count));
  return { rows: singleRow ? [[...weekdays, ...weekend]] : [weekdays, weekend], dayWidth };
}
