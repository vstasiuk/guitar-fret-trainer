import { practiceDay } from "./practiceHistory.ts";

export type ReminderPreferences = {
  enabled: boolean;
  hour: number;
  minute: number;
  days: number[];
  skipActiveDay: boolean;
  streakEnabled: boolean;
  offered: boolean;
};
export const defaults: ReminderPreferences = {
  enabled: true,
  hour: 19,
  minute: 0,
  days: [0, 1, 2, 3, 4, 5, 6],
  skipActiveDay: false,
  streakEnabled: true,
  offered: false,
};
export const disabledPreferences: ReminderPreferences = {
  ...defaults,
  enabled: false,
  streakEnabled: false,
};
export const REMINDER_PREFIX = "guitar-practice-reminder:";
export const STREAK_REMINDER_PREFIX = REMINDER_PREFIX + "streak:";
export const REMINDER_CHANNEL = "practice-reminders";

export function parsePreferences(raw: string | null): ReminderPreferences {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value) return defaults;
    const days = Array.isArray(value.days)
      ? [
          ...new Set<number>(
            value.days.filter(
              (d: unknown) =>
                typeof d === "number" &&
                Number.isInteger(d) &&
                d >= 0 &&
                d <= 6,
            ),
          ),
        ]
      : defaults.days;
    return {
      enabled:
        (typeof value.enabled === "boolean"
          ? value.enabled
          : defaults.enabled) && days.length > 0,
      hour:
        Number.isInteger(value.hour) && value.hour >= 0 && value.hour < 24
          ? value.hour
          : defaults.hour,
      minute:
        Number.isInteger(value.minute) && value.minute >= 0 && value.minute < 60
          ? value.minute
          : defaults.minute,
      days,
      skipActiveDay: value.skipActiveDay === true,
      streakEnabled: value.streakEnabled !== false,
      offered: value.offered === true,
    };
  } catch {
    return defaults;
  }
}

// One-shot notifications let us remove an already-active day without losing
// subsequent weeks. Keep below iOS's pending notification capacity.
export function planReminders(
  preferences: ReminderPreferences,
  now: Date,
  activityDates: readonly number[],
) {
  if (!preferences.enabled) return [];
  const dates: Date[] = [];
  for (let offset = 0; offset < 56; offset++) {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    date.setHours(preferences.hour, preferences.minute, 0, 0);
    if (date <= now || !preferences.days.includes(date.getDay())) continue;
    if (
      preferences.skipActiveDay &&
      activityDates.includes(practiceDay(date))
    )
      continue;
    dates.push(date);
  }
  return dates;
}

// Only the day immediately after the latest completed practice can be at risk.
// Schedule tomorrow after today's practice, so the reminder works with the app closed.
export function planStreakReminder(preferences: ReminderPreferences, now: Date, activityDates: readonly number[]) {
  if (!preferences.streakEnabled) return undefined;
  const today = practiceDay(now);
  const date = new Date(now);
  if (activityDates.includes(today)) date.setDate(now.getDate() + 1);
  else if (!activityDates.includes(today - 1)) return undefined;
  date.setHours(21, 30, 0, 0);
  return date > now ? date : undefined;
}

export function planNotificationRequests(preferences: ReminderPreferences, now: Date, activityDates: readonly number[], capacity = 56) {
  const streak = planStreakReminder(preferences, now, activityDates);
  const regular = planReminders(preferences, now, activityDates)
    .filter(date => date.getTime() !== streak?.getTime());
  const available = Math.max(0, capacity);
  const requests = regular.slice(0, Math.max(0, available - Number(Boolean(streak)))).map(date => ({ date, kind: 'regular' as const }));
  return [...requests, ...(streak && available > 0 ? [{ date: streak, kind: 'streak' as const }] : [])];
}
