import { weeksCollection } from "../lib/db/converters";
import {
  addDays,
  addHours,
  createUtcDateFromPerthParts,
  getCurrentPerthMondayDateKey,
} from "../lib/time/perth-time";
import { getScriptAdminDb, getScriptProjectId } from "./shared/firebase-admin";
import type { WeekDocument } from "../types/week";

const TOTAL_WEEKS = 8;

function getArgumentValue(flagName: string) {
  const match = process.argv.find((entry) => entry.startsWith(`${flagName}=`));
  return match ? match.slice(flagName.length + 1) : undefined;
}

function parseDateKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());

  if (!match) {
    throw new Error(
      `Invalid Perth start date "${value}". Use YYYY-MM-DD, for example 2026-04-06.`,
    );
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function getSeasonStartDateKey() {
  return (
    getArgumentValue("--start-date") ||
    process.env.SEASON_START_DATE ||
    getCurrentPerthMondayDateKey()
  );
}

async function main() {
  const db = getScriptAdminDb("seed:weeks");
  const startDateKey = getSeasonStartDateKey();
  const { year, month, day } = parseDateKey(startDateKey);
  const firstWeekMonday = createUtcDateFromPerthParts(year, month, day, 0, 0);
  const batch = db.batch();
  const now = new Date();

  for (let index = 0; index < TOTAL_WEEKS; index += 1) {
    const weekNumber = index + 1;
    const weekId = `week-${weekNumber}`;
    const weekStart = addDays(firstWeekMonday, index * 7);
    const opensAt = addHours(weekStart, 8);
    const locksAt = addHours(addDays(weekStart, 3), 16);
    const revealAt = addHours(addDays(weekStart, 4), 9);

    const week: WeekDocument = {
      weekNumber,
      opensAt,
      locksAt,
      revealAt,
      isActive: weekNumber === 1,
      createdAt: now,
    };

    batch.set(weeksCollection(db).doc(weekId), week);
  }

  await batch.commit();

  console.log(
    `Seeded ${TOTAL_WEEKS} weeks in Firestore for project ${getScriptProjectId()} starting from Perth Monday ${startDateKey}.`,
  );
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
