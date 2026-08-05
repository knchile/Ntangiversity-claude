/**
 * Derives a "current learning streak" (consecutive days with at least one
 * completed lesson, ending today or yesterday) purely from existing
 * LessonProgress.completedAt timestamps — no new schema, no new tracking,
 * just a display-layer computation over data the app already records.
 *
 * Day boundaries are computed in Africa/Lusaka (the app's display timezone)
 * so a lesson finished late at night doesn't get attributed to the wrong
 * day for a Zambia-based learner.
 */
const STREAK_TIMEZONE = "Africa/Lusaka";

function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: STREAK_TIMEZONE }).format(date); // YYYY-MM-DD
}

export function computeStreakDays(completedAtDates: Date[], now: Date = new Date()): number {
  if (completedAtDates.length === 0) return 0;

  const daysWithActivity = new Set(completedAtDates.map(dayKey));
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));

  // A streak only counts as "current" if it includes today or yesterday —
  // otherwise it's broken and should read as 0, not a stale high number.
  let cursor: Date;
  if (daysWithActivity.has(today)) {
    cursor = now;
  } else if (daysWithActivity.has(yesterday)) {
    cursor = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  } else {
    return 0;
  }

  let streak = 0;
  while (daysWithActivity.has(dayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
  }
  return streak;
}
