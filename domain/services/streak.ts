import { differenceInCalendarDays, startOfDay } from "date-fns";

export function computeStreak(days: Date[]): number {
  if (days.length === 0) {
    return 0;
  }

  const uniqueDays = Array.from(new Set(days.map((day) => startOfDay(day).toISOString())))
    .map((day) => new Date(day))
    .sort((a, b) => b.getTime() - a.getTime());

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i += 1) {
    const diff = differenceInCalendarDays(uniqueDays[i - 1], uniqueDays[i]);
    if (diff === 1) {
      streak += 1;
      continue;
    }
    break;
  }

  return streak;
}
