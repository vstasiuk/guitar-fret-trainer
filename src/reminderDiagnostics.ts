import { REMINDER_PREFIX } from './reminderPlan.ts';

export const REMINDER_TEST_ID = 'guitar-practice-reminder-test';

export function isOwnPracticeReminder(request: { identifier?: string; content: { data?: Record<string, unknown> | null } }): boolean {
  return request.identifier === REMINDER_TEST_ID ||
    !!request.identifier?.startsWith(REMINDER_PREFIX) ||
    request.content.data?.practiceReminder === true;
}

export function classifyTestReminderState(pending: readonly string[], presented: readonly string[]) {
  if (presented.includes(REMINDER_TEST_ID)) return 'presented';
  if (pending.includes(REMINDER_TEST_ID)) return 'pending';
  return 'notFound';
}
