import type { WeekRecord } from "@/types/week";

export function sortWeeksByNumber(weeks: WeekRecord[]) {
  return [...weeks].sort((left, right) => left.weekNumber - right.weekNumber);
}

export function selectFinalWeek(weeks: WeekRecord[]) {
  return (
    [...weeks].sort((left, right) => right.weekNumber - left.weekNumber)[0] ??
    null
  );
}

export function selectCurrentWeek(weeks: WeekRecord[], now = new Date()) {
  const sortedWeeks = sortWeeksByNumber(weeks);
  const currentByWindow = sortedWeeks.find((week, index) => {
    const nextWeek = sortedWeeks[index + 1];

    if (now < week.opensAt) {
      return false;
    }

    if (!nextWeek) {
      return true;
    }

    return now < nextWeek.opensAt;
  });

  if (currentByWindow) {
    return currentByWindow;
  }

  const explicitlyActiveWeek = sortedWeeks.find((week) => week.isActive);

  if (explicitlyActiveWeek) {
    return explicitlyActiveWeek;
  }

  return (
    sortedWeeks.find((week) => week.opensAt > now) ??
    sortedWeeks[sortedWeeks.length - 1] ??
    null
  );
}

export function getWeekLabel(week: WeekRecord, totalWeeks: number) {
  return `Week ${week.weekNumber} of ${totalWeeks}`;
}

export function selectRelevantWeeklyLeaderboardWeek(
  weeks: WeekRecord[],
  now = new Date(),
) {
  const sortedWeeks = sortWeeksByNumber(weeks);
  const revealedWeeks = [...sortedWeeks]
    .filter((week) => week.revealAt.getTime() <= now.getTime())
    .sort((left, right) => right.weekNumber - left.weekNumber);

  if (revealedWeeks.length > 0) {
    return revealedWeeks[0] ?? null;
  }

  const currentWindowWeek =
    sortedWeeks.find(
      (week) =>
        week.opensAt.getTime() <= now.getTime() &&
        week.revealAt.getTime() > now.getTime(),
    ) ?? null;

  if (currentWindowWeek) {
    return currentWindowWeek;
  }

  return sortedWeeks[0] ?? null;
}
