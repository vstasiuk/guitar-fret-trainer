// Keep a valid HH:MM prefix throughout editing. Reject invalid edits rather
// than silently changing the intended hour or minute.
export function editReminderTime(previous: string, input: string): string {
  // Backspace over the automatically inserted separator must remove a digit
  // too, otherwise the separator would be immediately reinserted.
  if (/^\d{2}:$/.test(previous) && input === previous.slice(0, -1)) {
    return input.slice(0, -1);
  }
  if (!/^[0-9]*:?[0-9]*$/.test(input)) return previous;
  if (input.includes(':') && input.indexOf(':') !== 2) return previous;
  const digits = input.replace(':', '');
  if (digits.length > 4) return previous;
  if (digits.length >= 1 && Number(digits[0]) > 2) return previous;
  if (digits.length >= 2 && Number(digits.slice(0, 2)) > 23) return previous;
  if (digits.length >= 3 && Number(digits[2]) > 5) return previous;
  return digits.length >= 2 ? digits.slice(0, 2) + ':' + digits.slice(2) : digits;
}

export function parseReminderTime(value: string): { hour: number; minute: number } | undefined {
  const match = /^([01][0-9]|2[0-3]):([0-5][0-9])$/.exec(value);
  return match ? { hour: Number(match[1]), minute: Number(match[2]) } : undefined;
}
