export type ReviewHistory = { attempts: number; completed: number; lastVisit: number };

export function canRequestReview(history: ReviewHistory, now: number) {
  if (history.attempts >= 2) return false;
  if (history.lastVisit === 0) return history.completed >= 3;
  return history.completed >= 10 && now - history.lastVisit >= 7 * 24 * 60 * 60 * 1000;
}
